const folderOptionIcons = document.querySelectorAll(".folder-menu-icon");
const folderOptionsModal = document.querySelector(".folder-options-modal");
const renameFolderBtn = document.querySelector(".rename-folder-option");
const renameFolderModal = document.querySelector(".rename-folder-modal");
const closeRenameModalBtn = document.querySelector(".btn-close");

// Open fodler options
document.addEventListener("click", (e) => {
  const target = e.target.closest(".folder-menu-icon");

  if (target) {
    e.preventDefault();

    // Calculate coords and place modal relative to clicked folder options icon
    const rect = target.getBoundingClientRect();
    const x = rect.left;
    const y = rect.top;
    folderOptionsModal.style.display = "block";
    folderOptionsModal.style.top = `${y}px`;
    folderOptionsModal.style.left = `${x}px`;
    folderOptionsModal.style.transform = "translate(-100%, 1rem)";

    // Populate folder options form action to connect options buttons to backend
    const link = e.target.closest("a");
    if (link) {
      const folderId = link.dataset.id;

      if (folderId) {
        const folderDeleteForm = document.querySelector(
          ".folder-options-modal__form"
        );
        folderDeleteForm.action = `/drive/handle-folder-actions/${folderId}`;
      }
    }
  }
});

// Populate folderId (fetched from folder link) for rename form action after rename fodler otpion is clicked
document.addEventListener("click", (e) => {
  const target = e.target.closest("a");
  if (target) {
    folderId = target.dataset.id;
  }
});

renameFolderBtn.addEventListener("click", (e) => {
  e.preventDefault();
  const folderRenameForm = renameFolderModal.querySelector("form");
  folderRenameForm.action = `/drive/handle-folder-actions/${folderId}`;
  folderRenameForm.dataset.id = folderId;
  console.log(folderRenameForm);
  renameFolderModal.style.display = "block";
  folderOptionsModal.style.display = "none";
});

closeRenameModalBtn.addEventListener("click", () => {
  renameFolderModal.style.display = "none";
});

// Close folder options modal upon clicking anywhere else
window.addEventListener("click", (e) => {
  const icon = e.target.closest(".folder-menu-icon");
  const menu = e.target.closest(".folder-options-modal");

  if (!icon && !menu) {
    folderOptionsModal.style.display = "none";
  }
});
