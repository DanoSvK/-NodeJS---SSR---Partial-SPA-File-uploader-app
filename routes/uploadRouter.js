const { Router } = require("express");
const uploadRouter = Router();
const controller = require("../controllers/dbController");

// Setup Multer
const multer = require("multer");
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Import file
uploadRouter.post("/file", upload.single("file"), controller.insertFile);

// Import file into folder
uploadRouter.post(
  "/:folderId/file",
  upload.single("file"),
  controller.insertFile
);

// Import folder into main view
uploadRouter.post("/folder", controller.insertFolder);

// Import folder into folder view
uploadRouter.post("/folder/:folderId", controller.insertFolder);

module.exports = uploadRouter;
