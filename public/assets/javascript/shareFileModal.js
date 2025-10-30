const shareFileModal = document.querySelector(".share-file-modal");
const shareBtn = document.querySelector(".share");
const shareUrlInput = document.querySelector(".share-url-input");
const generateShareUrlBtn = document.querySelector(".generate-share-url");
const shareLinkForm = document.querySelector(".share-link-form");
const shareFileCloseBtn = document.querySelectorAll(
  ".btn-close__share-file-modal"
);

generateShareUrlBtn.disabled = true;

shareBtn.addEventListener("click", (e) => {
  const form = e.target.closest(".file-info-form");
  currFileId = form.dataset.id;

  shareFileModal.style.display = "block";
  overlay.style.zIndex = 10;

  shareLinkForm.action = `/drive/get-share-url/${currFileId}`;
});

shareFileCloseBtn.forEach((btn) => {
  btn.addEventListener("click", () => {
    shareFileModal.style.display = "none";
    overlay.style.display = "block";
    overlay.style.zIndex = 8;
    shareUrlInput.style.display = "none";
    shareUrlInput.value = "";
  });
});

generateShareUrlBtn.addEventListener("click", async () => {
  const fileId = currFileId;
  try {
    const expiration = generateShareUrlBtn.dataset.expiration;
    // Use a URL parameter to match the server route
    const response = await fetch(
      `/drive/get-share-url/${fileId}/${expiration}`
    );
    const data = await response.json();

    shareUrlInput.style.display = "block";
    shareUrlInput.value = data.downloadUrl;
  } catch (error) {
    console.error("Error fetching share URL:", error);
    shareUrlInput.value = "Error generating link.";
  }
});

document.body.addEventListener("click", (e) => {
  const shareExpirationBtn = e.target.closest(".share-expiration-grid button");
  const allShareExpirationBtns = shareFileModal.querySelectorAll(
    ".share-expiration-grid button"
  );

  if (shareExpirationBtn) {
    for (i = 0; i < allShareExpirationBtns.length; i++) {
      allShareExpirationBtns[i].classList.remove("share-expiration-active");
    }
    generateShareUrlBtn.dataset.expiration =
      shareExpirationBtn.dataset.expiration;
    shareExpirationBtn.classList.add("share-expiration-active");
    generateShareUrlBtn.disabled = false;
  }
});
