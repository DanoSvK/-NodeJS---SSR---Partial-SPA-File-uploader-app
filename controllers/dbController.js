const path = require("path");
const db = require("../db/queries");
const { v4: uuidv4 } = require("uuid");
const { validate: isUuid } = require("uuid");
const archiver = require("archiver");
const AppError = require("../middlewares/errorMiddleware").AppError;
const supabase = require("../supabaseClient");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const catchAsync = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
};

function sendSuccess(res, message, data = {}) {
  res.status(200).json({
    status: "success",
    message,
    ...data,
  });
}

const insertFile = catchAsync(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError("Please select a file before uploading.", 400));
  }

  const { originalname, mimetype: mimeType, size: fileSize, buffer } = req.file;

  const folderId = req.params.folderId || null;
  const userId = req.user.id;

  const fileId = uuidv4();
  const ext = path.extname(originalname);

  // Encoding files into unique ids with extensions to handle files with the same name (targeted by their ID instead, on Supabase DB side)
  const newFileName = `${fileId}${ext}`;

  // Creating a file path property for Supabase DB to fetch files
  const folderPath = folderId ? `${folderId}/` : "";
  const uploadPath = `${req.user.username}/${folderPath}${newFileName}`;

  // Upload to Supabase Storage
  // Note: req.file.buffer requires you to configure multer with `storage: multer.memoryStorage()`
  const { data, error } = await supabase.storage
    .from("uploads") // bucket name
    .upload(uploadPath, buffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (error) {
    console.error("Supabase upload error:", error);
    return next(new AppError("Error uploading file to storage", 500));
  }

  // Supabase storage URL path (you can build URL or store the path)
  const filePath = `${req.user.username}/${folderPath}${newFileName}`;

  // Insert file metadata in your DB
  const newFileData = await db.queryInsertFile(
    fileId,
    originalname,
    newFileName,
    folderId,
    userId,
    fileSize,
    mimeType,
    filePath
  );

  sendSuccess(res, "File uploaded successfully", {
    data: newFileData,
  });
});

const insertFolder = catchAsync(async (req, res, next) => {
  let folderName = req.body.folder || null;
  const parentId = req.params.folderId || null;
  const userId = req.user.id;

  if (!folderName) {
    folderName = "New Folder";
  }

  const newFolderData = await db.queryInsertFolder(
    folderName,
    parentId,
    userId
  );

  sendSuccess(res, "Folder created successfully", {
    data: newFolderData,
  });
});

const getAllNonFolderFilesAndParenFolders = catchAsync(
  async (req, res, next) => {
    const userId = req.user.id;
    const username = req.user.username;

    const [files, folders] = await Promise.all([
      db.queryGetNonFolderFiles(userId),
      db.queryGetAllParentFolders(userId),
    ]);

    sendSuccess(res, "Data fetched successfully", {
      data: {
        username,
        files,
        folders,
      },
    });
  }
);

const deleteFileById = catchAsync(async (req, res, next) => {
  const userId = req.user.id;
  const fileId = req.body.fileId;
  const file = await db.queryGetFileById(fileId, userId);

  if (!file) {
    console.error("File not found in database");
    return next(new AppError("File not found", 404));
  }

  const { error } = await supabase.storage.from("uploads").remove([file.path]);
  if (error)
    return next(new AppError("Could not delete file from storage", 500));

  await db.queryDeleteFileById(fileId, userId);

  sendSuccess(
    res,
    `File ${file.original_name} has been successfully removed.`,
    {
      data: file,
    }
  );
});

const renderFolderPage = catchAsync(async (req, res, next) => {
  // Set page request flag for error handler
  req.isPageRequest = true;

  const userId = req.user.id;

  const folderId = req.params.folderId;
  if (!isUuid(folderId)) {
    return next(new AppError("Page does not exist", 400));
  }

  const folderExists = await db.queryGetFolderById(folderId, userId);
  if (!folderExists) {
    return next(new AppError("Page does not exist", 404));
  }

  res.render("folder", { title: "Folders" });
});

const getFolderPageData = catchAsync(async (req, res, next) => {
  const userId = req.user.id;
  const username = req.user.username;
  const folderId = req.params.folderId;
  const currFolderId = req.params.folderId;

  const [folders, files, breadcrumb] = await Promise.all([
    db.queryGetChildFoldersByParentId(folderId, userId),
    db.queryGetChildFilesByParentId(folderId, userId),
    db.queryGetBreadcrumb(currFolderId, userId),
  ]);
  sendSuccess(res, "oke", {
    data: {
      folders,
      files,
      folderId,
      breadcrumb,
      username,
    },
  });
});

// Delete folder with all other folders and files inside
const deleteFolder = catchAsync(async (req, res, next) => {
  const userId = req.user.id;
  const folderId = req.params.folderId;
  const username = req.user.username;
  const targetFolderPath = username + "/" + folderId;

  // SQL ON DELETE CASCADE automatically delets all child folders as well
  await db.queryDeleteFolder(folderId, userId);

  /* Supabase syntax to select "uploads" bucket, get all files inside "targetFolderPath"
     and include all files inside all subfolders too using "recursive: true" */
  const { data, error } = await supabase.storage
    .from("uploads")
    .list(targetFolderPath, { recursive: true });

  const filePaths = data.map((file) => `${targetFolderPath}/${file.name}`);

  await supabase.storage.from("uploads").remove(filePaths);

  res.redirect("/drive");
});

const renameFolder = catchAsync(async (req, res, next) => {
  const userId = req.user.id;
  const newName = req.body.rename;
  const folderId = req.body.folderId;
  console.log(!newName);
  if (!newName) {
    return next(new AppError("Nou nou", 400));
  }
  await db.queryRenameFolder(folderId, newName, userId);

  sendSuccess(res, "Folder created successfully", {
    data: newName,
  });
});

const downloadFolder = catchAsync(async (req, res, next) => {
  const userId = req.user.id;
  const folderId = req.params.folderId;
  const folder = await db.queryGetFolderById(folderId, userId);
  const folderName = folder.name;
  const zipName = `${folderName}.zip`;

  // Set headers BEFORE piping archive
  res.setHeader("Content-Disposition", `attachment: filename=${zipName}`);
  res.setHeader("Content-Type", "application/zip");

  const archive = archiver("zip", { zlib: { level: 9 } });

  archive.on("error", (err) => {
    console.error("Archive error:", err);
    res.status(500).send("Could not create ZIP.");
  });

  // Pipe archive data to response
  archive.pipe(res);

  // Fetch file metadata from your DB
  const allFiles = await db.queryGetAllFilesInFolderTree(folderId, userId);
  for (const file of allFiles.rows) {
    // Download file from Supabase
    const { data, error } = await supabase.storage
      .from("uploads")
      .download(file.path);

    if (error) {
      console.error("Supabase download error:", error);
      continue; // skip file
    }

    const folderHierarchy =
      (await db.queryGetFolderHierarchyByFolderId(folderId, userId)) || null;

    // Convert to a stream for archiver
    // data is a Blob (in Node.js via supabase-js v2 it’s an ArrayBuffer)
    const buffer = Buffer.from(await data.arrayBuffer());

    let path = "";
    for (const folder of folderHierarchy) {
      const resultFolder = await db.queryGetFolderById(folder.id, userId);
      const folderName = resultFolder.name;
      path += `${folderName}/`;
      if (file.folder_id === folder.id) {
        break;
      }
    }
    archive.append(buffer, { name: `${path}/${file.original_name}` });
  }
  archive.finalize();
});

const downloadFile = catchAsync(async (req, res, next) => {
  let fileId;
  let userId = null;

  if (req.params.token) {
    const token = req.params.token;
    // If the token is invalid or expired, it’ll throw
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      fileId = decoded.fileId;
    } catch (err) {
      return next(new AppError("Invalid or expired download link", 401));
    }
  } else if (req.params.fileId) {
    fileId = req.params.fileId;
    userId = req.user?.id;
  }

  if (!isUuid(fileId)) {
    return next(new AppError("File does not exist", 404));
  }

  const file = await db.queryGetFileById(fileId, userId);

  if (!file) {
    return next(new AppError("File not found", 404));
  }

  // ✅ Always quote filename to avoid issues
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${file.original_name}"`
  );
  res.setHeader("Content-Type", file.mime_type);
  res.setHeader("Cache-Control", "no-store");

  const { data, error } = await supabase.storage
    .from("uploads")
    .download(file.path);

  if (error || !data) {
    return next(new AppError("File could not be downloaded from storage", 500));
  }

  const buffer = Buffer.from(await data.arrayBuffer());
  res.send(buffer); // send file to client
});

const createShareableLink = catchAsync(async (req, res) => {
  const fileId = req.params.fileId;
  const expiresIn = req.params.expiration;
  const protocol = req.protocol;
  const host = req.get("host");

  if (!isUuid(fileId)) {
    return next(new AppError("File does not exist", 404));
  }

  const token = jwt.sign(
    { fileId },
    process.env.JWT_SECRET,
    { expiresIn } // e.g. "2h", "3d"
  );

  // This is a simple URL with the fileId directly in it
  const downloadUrl = `${protocol}://${host}/drive/download/${token}`;

  // Send back just the URL as a piece of data
  sendSuccess(res, "Download link successfully generated.", {
    downloadUrl: downloadUrl,
  });
});

const getUserByUsername = catchAsync(async (req, res, next) => {
  const userInput = req.query.input;
  const username = await db.queryGetUserByUsername(userInput);

  if (!username) {
    sendSuccess(res, "Username available", { username: username });
  } else {
    sendSuccess(res, "Username taken", { username: username });
  }
});

const getUserByEmail = catchAsync(async (req, res, next) => {
  const userInput = req.query.input;
  const email = await db.queryGetUserByEmail(userInput);
  if (!email) {
    sendSuccess(res, "Email available", { email: email });
  } else {
    sendSuccess(res, "Email taken", { email: email });
  }
});

// Helper controller
const getFolderById = catchAsync(async (req, res, next) => {
  const folderId = req.params.folderId;

  if (!isUuid(folderId)) {
    return next(new AppError("Page not found!", 404));
  }

  const userId = req.user.id;
  const folder = await db.queryGetFolderById(folderId, userId);

  if (!folder) {
    return next(
      new AppError("You do not have permission to view this page", 403)
    );
  }

  return folder;
});

module.exports = {
  insertFile,
  getAllNonFolderFilesAndParenFolders,
  insertFolder,
  deleteFileById,
  getFolderPageData,
  deleteFolder,
  renameFolder,
  downloadFolder,
  downloadFile,
  createShareableLink,
  getUserByUsername,
  getUserByEmail,
  getFolderById,
  renderFolderPage,
};
