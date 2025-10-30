const { Router } = require("express");
const indexRouter = Router();
const controller = require("../controllers/dbController");
require("dotenv").config();

// Render main view
indexRouter.get("/", (req, res) => {
  res.render("main", {
    title: "Homepage",
  });
});

// Fetch main view data
indexRouter.get(
  "/api/files-and-folders",
  controller.getAllNonFolderFilesAndParenFolders
);

// Render folder view
indexRouter.get("/:folderId", controller.renderFolderPage);

// Fetch and send folder view data to frontend
indexRouter.get(
  "/:folderId/api/files-and-folders",
  controller.getFolderPageData
);

// Delete file
indexRouter.post("/handle-file-actions/:fileId", controller.deleteFileById);

// Download file from website
indexRouter.get("/handle-file-actions/:fileId", controller.downloadFile);

// Download file from sharable link
indexRouter.get("/download/:token", controller.downloadFile);

// Create and send the link to the client
indexRouter.get(
  "/get-share-url/:fileId/:expiration",
  controller.createShareableLink
);

// Delete, rename and download folder
indexRouter.post("/handle-folder-actions/:folderId", (req, res) => {
  if (req.body.delete) return controller.deleteFolder(req, res);
  if (req.body.rename) return controller.renameFolder(req, res);
  if (req.body.download) return controller.downloadFolder(req, res);
});

module.exports = indexRouter;
