const fileForm = document.querySelector(".upload-file-form");
const folderForm = document.querySelector(".create-folder-form");
const renameFolderForm = document.querySelector(".rename-folder-form");
const errorModal = document.querySelector("#error-modal");
const modalWindow = document.querySelector(".modal-window");
const modalMessage = document.querySelector(".modal-message");
const modalCloseBtn = document.querySelector(".modal-close");
const deleteFileBtn = document.querySelector(".delete-file-btn");
const fileInfoForm = document.querySelector(".file-info-form");
const loaderWrapper = document.querySelector(".loader-wrapper");
const btn = document.querySelector(".file-upload-btn");

function showModal(message) {
  modalMessage.textContent = message;
  modalWindow.style.display = "flex";
}

function showLoader() {
  loaderWrapper.style.display = "block";
  btn.disabled = true;
}

function hideLoader() {
  loaderWrapper.style.display = "none";
  btn.disabled = false;
}

function closeUploadModal(elClass) {
  document.querySelector(elClass).style.display = "none";
  overlay.style.display = "none";
}

modalCloseBtn.addEventListener("click", () => {
  modalWindow.style.display = "none";
});

// File creation
fileForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  showLoader();
  const formData = new FormData(fileForm);

  try {
    const res = await fetch(fileForm.action, {
      method: "POST",
      body: formData,
    });
    const result = await res.json();

    if (!res.ok) {
      throw new Error(result.message || "Something went wrong.");
    }
    const { id, original_name, size, created_at, mime_type, folder_id } =
      result.data;
    +(
      // Add newly created file into files array from mainTemplate.js, so file options modal can be triggered without page refresh
      files.push({
        id,
        original_name,
        size,
        created_at,
        mime_type,
        folder_id: folder_id || null,
      })
    );

    // Pushing result.data into array beforfe passing it to renderFile() function, so it satisfies renderFile() function in renderFodlerAndFile.js file
    const resultArray = [];
    resultArray.push(result.data);

    // Render files
    const filesList = document.getElementById("files-list");
    renderFile(resultArray, filesList);
    hideLoader();
    closeUploadModal(".file-form");
  } catch (err) {
    console.error("Error details:", err);
    showModal("Could not connect to server. Try again later.");
    hideLoader();
  }
});

// Folder Creation
folderForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  await handleFolderCreation();
});

async function handleFolderCreation() {
  let folderName = folderForm.querySelector("input[name='folder']").value;
  if (!folderName) folderName = "New Folder";

  try {
    const res = await fetch(folderForm.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folder: folderName }),
    });

    const result = await res.json();

    if (!res.ok) {
      throw new Error(result.message || "Something went wrong.");
    }
    const folderGrid = document.getElementById("folders-grid");
    renderFolder([result.data], folderGrid); // use your existing renderFolder function
    closeUploadModal(".folder-form");
  } catch (err) {
    showModal("Could not connect to server. Try again later.");
  }
}

// Folder Rename
renameFolderForm.addEventListener("click", async (e) => {
  const renameBtn = e.target.closest(".rename-folder-submit");
  if (!renameBtn) return; // only proceed if rename button clicked

  e.preventDefault();
  await handleFolderRename();
});

async function handleFolderRename() {
  const folderId = renameFolderForm.dataset.id;
  const newFolderName = renameFolderForm.querySelector(
    "input[name='rename']"
  ).value;

  if (!newFolderName) {
    showModal("Folder name cannot be empty");
    return;
  }

  try {
    const res = await fetch(renameFolderForm.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ folderId, rename: newFolderName }),
    });

    if (!res.ok) {
      throw new Error(result.message || "Could not rename folder");
    }

    const result = await res.json();

    // Update folder name in the UI
    const foldersGrid = document.querySelector(".folders-grid");
    const folderEl = foldersGrid.querySelector(`[data-id='${folderId}'] p`);
    if (folderEl) folderEl.textContent = result.data;

    renameFolderModal.style.display = "none";
  } catch (err) {
    showModal("Could not connect to server. Try again later.");
  }
}

// File Deletion
fileInfoForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  showLoader();
  try {
    const fileId = e.target.dataset.id;

    // DELETE
    const res = await fetch(`/drive/handle-file-actions/${fileId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fileId, delete: true }),
    });

    if (!res.ok) {
      throw new Error(result.message || "Could not delete file");
    }

    const data = await res.json();

    // Get a list of files and find the deleted one based on BE folderId compared to dataset folderId and remove from FE
    const files = document.querySelectorAll(".file");
    const filesArray = Array.from(files);
    const fileToDelete = filesArray.find(
      (file) => data.data.id === file.dataset.id
    );
    fileToDelete.remove();

    showModal("File deleted!");
    fileOptionsModal.style.display = "none";
    overlay.style.display = "none";
    hideLoader();
  } catch (err) {
    showModal(err);
    hideLoader();
  }
});
