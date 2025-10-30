// Render folder page
document.addEventListener("DOMContentLoaded", async () => {
  try {
    // Getting folder ID from URL
    const pathParts = window.location.pathname.split("/");
    const clickedFolderId = pathParts[2];

    // Populating upload modals with folder ID
    document.querySelector(
      ".create-folder-form"
    ).action = `/upload/folder/${clickedFolderId}`;

    document.querySelector(
      ".upload-file-form"
    ).action = `/upload/${clickedFolderId}/file`;

    const res = await fetch(`/drive/${clickedFolderId}/api/files-and-folders`);
    const result = await res.json();

    if (result.status !== "success") {
      showModal("Error", result.message || "Failed to load files/folders.");
      return;
    }

    ({ folders, files, folderId, breadcrumb, username } = result.data);

    document.querySelector(".username").textContent = username;
    const breadcrumbTemplate = breadcrumb
      .map(
        (item) => `
  <li>
    <a href="/drive/${item.id}">
      <span class="breadcrumb-text">${item.name}</span>
    </a>
  </li>
`
      )
      .join("");

    document
      .querySelector(".breadcrumb-list")
      .insertAdjacentHTML("beforeend", breadcrumbTemplate);

    // Render folders
    const folderGrid = document.getElementById("folders-grid");
    folderGrid.innerHTML = "";
    renderFolder(folders, folderGrid);

    // Render files
    const filesList = document.getElementById("files-list");
    filesList.innerHTML = "";
    renderFile(files, filesList);
  } catch (err) {
    console.error(err);
    showModal("Unexpected error loading homepage data.");
  }
});

// File info modal rendering
// Modal setup
const fileOptionsModal = document.querySelector(".file-options-modal");
const closeFileInfoBtn = document.querySelectorAll(".btn-close__file-modal");
let currFileId;

// Event delegation for files
document.addEventListener("click", (e) => {
  const target = e.target.closest(".file");
  if (!target) return;

  // Remove old active state
  document
    .querySelectorAll(".file")
    .forEach((f) => f.classList.remove("file-active"));

  target.classList.add("file-active");
  const fileId = target.dataset.id;
  const fileDetails = files.find((f) => f.id === fileId);
  currFileId = fileDetails.id;

  // Get modal elements
  const modalFileName = fileOptionsModal.querySelector(".modal-file-name");
  const modalFileType = fileOptionsModal.querySelector(".modal-file-type");
  const modalFileSize = fileOptionsModal.querySelector(".modal-file-size");
  const modalFileCreatedAt = fileOptionsModal.querySelector(
    ".modal-file-created_at"
  );
  const fileInfoForm = fileOptionsModal.querySelector(".file-info-form");

  // Populate modal

  fileInfoForm.action = `/drive/handle-file-actions/${fileDetails.id}`;
  fileInfoForm.dataset.id = fileDetails.id;

  const downloadBtn = document.querySelector(".download-file-btn");

  // Dynamically assign fileId for the click
  downloadBtn.onclick = () => {
    window.location.href = `/drive/handle-file-actions/${fileDetails.id}`;
  };

  modalFileName.textContent = fileDetails.name;
  modalFileType.textContent = fileDetails.mime_type;

  const isFileInMb = fileDetails.size / (1024 * 1024) >= 1;
  modalFileSize.textContent = isFileInMb
    ? `${(fileDetails.size / (1024 * 1024)).toFixed(2)} MB`
    : `${(fileDetails.size / 1024).toFixed(2)} KB`;

  modalFileCreatedAt.textContent = new Date(
    fileDetails.created_at
  ).toLocaleDateString();

  // Show modal
  fileOptionsModal.style.display = "flex";
  overlay.style.display = "block";
});

// Close modal
closeFileInfoBtn.forEach((btn) =>
  btn.addEventListener("click", () => {
    fileOptionsModal.style.display = "none";
    overlay.style.display = "none";
    document
      .querySelectorAll(".file")
      .forEach((f) => f.classList.remove("file-active"));
  })
);
