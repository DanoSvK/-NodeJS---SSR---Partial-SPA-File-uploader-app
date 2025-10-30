const fetchData = async () => {
  try {
    const res = await fetch("/drive/api/files-and-folders");
    const data = await res.json();

    if (data.status !== "success") {
      showModal(data.message || "Failed to load files/folders.");
      return;
    }

    return data;
  } catch (err) {
    console.error(err);
  }
};

async function renderMainHTML() {
  try {
    const result = await fetchData();
    if (!result) return;

    ({ username, files, folders } = result.data);

    document.getElementById("username").textContent = username;
    document.querySelector(".upload-file-form").action = "/upload/file";
    document.querySelector(".create-folder-form").action = "/upload/folder";

    // Render folders
    const folderGrid = document.getElementById("folders-grid");
    folderGrid.innerHTML = "";
    renderFolder(folders, folderGrid);

    // Render files
    const filesList = document.getElementById("files-list");
    filesList.innerHTML = "";

    renderFile(files, filesList); // prettier-ignore
  } catch (err) {
    console.error(err);
    showModal("Unexpected error loading homepage data.");
  }
}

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

// Run on DOM load
document.addEventListener("DOMContentLoaded", () => {
  renderMainHTML();
});
