function renderFolder(folders, parentEl) {
  folders.forEach((folder) => {
    const a = document.createElement("a");
    a.href = `/drive/${folder.id}`;
    a.dataset.id = folder.id;
    a.innerHTML = `
             <div class="folder">
               <div class="folder-flex">
                 <i class="bi bi-folder"></i>
                 <p>${folder.name}</p>
               </div>
               <div class="folder-menu-icon">
                 <i class="bi bi-three-dots-vertical"></i>
               </div>
             </div>
           `;
    parentEl.appendChild(a);
  });
}

function renderFile(files, parentEl) {
  files.forEach((file) => {
    // Create elements
    const fileDiv = document.createElement("tr");
    fileDiv.className = "file";
    fileDiv.dataset.id = file.id;

    // Format size to readable format
    const formattedFileSize =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
        : `${(file.size / 1024).toFixed(2)} KB`;

    // Format time
    const fileCreatedAt = new Date(file.created_at).toLocaleDateString();

    fileDiv.innerHTML = `
              <td class="file-wrapper">
                <i class="bi bi-file-earmark"></i>
                <p class="file-name">Name: ${file.original_name}</p>
              </td>
              <td>Size: ${formattedFileSize}</td>
              <td>Created at: ${fileCreatedAt}</td>
            `;

    parentEl.appendChild(fileDiv);
  });
}
