const pool = require("./pool");
const { v4: uuidv4 } = require("uuid");

const DEL_QUERY = `WITH RECURSIVE folder_tree AS (
  SELECT id 
  FROM folders 
  WHERE id = $1 AND user_id = $2

  UNION ALL

  SELECT f.id
  FROM folders f
  INNER JOIN folder_tree ft ON f.parent_id = ft.id
  WHERE user_id = $2
)
SELECT id FROM folder_tree;`;

const FOLDER_TREE = `
WITH RECURSIVE folder_tree AS (
  SELECT id 
  FROM folders 
  WHERE id = $1 AND user_id = $2

  UNION ALL

  SELECT f.id
  FROM folders f
  INNER JOIN folder_tree ft ON f.parent_id = ft.id
  WHERE user_id = $2
)
SELECT id FROM folder_tree;
`;

const BREADCRUMB = `
WITH RECURSIVE breadcrumb AS (
  SELECT id, name, parent_id, created_at
  FROM folders
  WHERE id = $1 AND user_id = $2

  UNION ALL

  SELECT f.id, f.name, f.parent_id, f.created_at
  FROM folders f
  INNER JOIN breadcrumb b ON f.id = b.parent_id
)
SELECT * FROM breadcrumb ORDER BY created_at;
`;

async function queryInsertFile(
  fileId,
  original_name,
  internal_name,
  folderId,
  userId,
  fileSize,
  mimeType,
  path
) {
  try {
    const result = await pool.query(
      "INSERT INTO files (id, original_name, internal_name, folder_id, user_id, size, mime_type, path) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *",
      [
        fileId,
        original_name,
        internal_name,
        folderId,
        userId,
        fileSize,
        mimeType,
        path,
      ]
    );
    return result.rows[0];
  } catch (err) {
    console.error("Database error in queryInsertFile:", err);
    throw err;
  }
}

async function queryInsertFolder(folderName, parentId, userId) {
  try {
    const folderId = uuidv4();
    const result = await pool.query(
      "INSERT INTO folders (id, name, parent_id, user_id) VALUES ($1, $2, $3, $4) RETURNING *",
      [folderId, folderName, parentId, userId]
    );

    return result.rows[0];
  } catch (err) {
    console.error("Database error in queryInsertFolder:", err);
    throw err;
  }
}

async function queryGetNonFolderFiles(userId) {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM files WHERE folder_id IS NULL AND user_id = $1",
      [userId]
    );
    return rows;
  } catch (err) {
    console.error("Database error in queryGetNonFolderFiles:", err);
  }
}

async function queryGetAllParentFolders(userId) {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM folders WHERE parent_id IS NULL AND user_id = $1 ORDER BY created_at ASC",
      [userId]
    );
    return rows;
  } catch (err) {
    console.error("Database error in queryGetAllParentFolders:", err);
    throw err;
  }
}

async function queryDeleteFileById(fileId, userId) {
  try {
    const { rows } = await pool.query(
      "DELETE FROM files WHERE id = $1 AND user_id = $2 RETURNING *",
      [fileId, userId]
    );
    return rows[0];
  } catch (err) {
    console.error("Database error in queryDeleteNonFolderFileById:", err);
    throw err;
  }
}

async function queryGetChildFoldersByParentId(folderId, userId) {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM folders WHERE parent_id = $1 AND user_id = $2 ORDER BY created_at ASC",
      [folderId, userId]
    );
    return rows;
  } catch (err) {
    console.error("Database error in queryGetChildFoldersByParentId:", err);
    throw err;
  }
}

async function queryGetChildFilesByParentId(folderId, userId) {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM files WHERE folder_id = $1 AND user_id = $2",
      [folderId, userId]
    );
    return rows;
  } catch (err) {
    console.log("Database error in queryGetChildFilesByParentId:", err);
    throw err;
  }
}

async function queryGetBreadcrumb(currFolderId, userId) {
  try {
    const { rows } = await pool.query(BREADCRUMB, [currFolderId, userId]);
    return rows;
  } catch (err) {
    console.log("Database error in queryGetBreadcrumb:", err);
    throw err;
  }
}

async function queryGetFolderHierarchyByFolderId(currFolderId, userId) {
  try {
    const { rows } = await pool.query(FOLDER_TREE, [currFolderId, userId]);
    return rows;
  } catch (err) {
    console.log("Database error in queryGetBreadcrumb:", err);
    throw err;
  }
}

async function queryGetAllFilesInFolderTree(currFolderId, userId) {
  try {
    const { rows } = await pool.query(FOLDER_TREE, [currFolderId, userId]);
    const folderIds = rows.map((row) => row.id);
    const files = await pool.query(
      "SELECT * FROM files WHERE folder_id = ANY($1::uuid[]) AND user_id = $2",
      [folderIds, userId]
    );
    return files;
  } catch (err) {
    console.log("Database error in queryGetBreadcrumb:", err);
    throw err;
  }
}

async function queryDeleteFolder(folderId, userId) {
  try {
    const { rows } = await pool.query(DEL_QUERY, [folderId, userId]);
    const folderIds = rows.map((row) => row.id);
    const files = await pool.query(
      "SELECT * FROM files WHERE folder_id = ANY($1::uuid[]) AND user_id = $2",
      [folderIds, userId]
    );
    await pool.query(
      "DELETE FROM folders WHERE id = ANY($1::uuid[]) AND user_id = $2",
      [folderIds, userId]
    );
    return files;
  } catch (err) {
    console.log("Database error in queryDeleteFolder:", err);
    throw err;
  }
}

async function queryGetFilenameById(fileId, userId) {
  try {
    const { rows } = await pool.query(
      "SELECT original_name FROM files WHERE id = $1 AND user_id = $2",
      [fileId, userId]
    );
    return rows;
  } catch (err) {
    console.log("Database error in queryGetFilenameById:", err);
    throw err;
  }
}

async function queryRenameFolder(folderId, newName, userId) {
  try {
    await pool.query(
      "UPDATE folders SET name = $2 WHERE id = $1 AND user_id = $3",
      [folderId, newName, userId]
    );
  } catch (err) {
    console.log("Database error in queryRenameFolder:", err);
    throw err;
  }
}

async function queryGetFileById(fileId, userId) {
  try {
    if (userId) {
      // Authenticated: only fetch files owned by this user
      const { rows } = await pool.query(
        "SELECT * FROM files WHERE id = $1 AND user_id = $2",
        [fileId, userId]
      );
      return rows[0];
    } else {
      // Public shareable: ignore userId
      const { rows } = await pool.query("SELECT * FROM files WHERE id = $1", [
        fileId,
      ]);
      return rows[0];
    }
  } catch (err) {
    console.log("Database error in queryGetFileById:", err);
    throw err;
  }
}

async function queryGetUserByUsername(userInput) {
  try {
    const { rows } = await pool.query(
      "SELECT username FROM users WHERE username = $1",
      [userInput]
    );
    return rows[0];
  } catch (err) {
    console.log("Database error in queryGetUserByInput:", err);
    throw err;
  }
}

async function queryGetUserByEmail(userInput) {
  try {
    const { rows } = await pool.query(
      "SELECT email FROM users WHERE email = $1 OR email = $1",
      [userInput]
    );
    return rows[0];
  } catch (err) {
    console.log("Database error in queryGetUserByInput:", err);
    throw err;
  }
}

async function queryGetFolderById(folderId, userId) {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM folders WHERE id = $1 AND user_id = $2",
      [folderId, userId]
    );
    return rows[0];
  } catch (err) {
    console.error(err);
    throw err;
  }
}

module.exports = {
  queryInsertFile,
  queryGetNonFolderFiles,
  queryInsertFolder,
  queryGetAllParentFolders,
  queryDeleteFileById,
  queryGetChildFoldersByParentId,
  queryGetChildFilesByParentId,
  queryGetBreadcrumb,
  queryDeleteFolder,
  queryGetFilenameById,
  queryRenameFolder,
  queryGetFileById,
  queryGetUserByUsername,
  queryGetUserByEmail,
  queryGetFolderById,
  queryGetAllFilesInFolderTree,
  queryGetFolderHierarchyByFolderId,
};
