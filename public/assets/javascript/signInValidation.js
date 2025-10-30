const signInForm = document.querySelector(".sign-in-form");
const errorMsg = document.querySelector(".sign-in__error");

const usernameInput = document.querySelector(".sign-in__username");
const usernameError = document.querySelector(".sign-in__username-error");

const passwordInput = document.querySelector(".sign-in__password");
const passwordError = document.querySelector(".sign-in__password-error");

signInForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  let hasError;
  usernameError.textContent = "";
  usernameInput.style.borderColor = "#36363b";
  passwordError.textContent = "";
  passwordInput.style.borderColor = "#36363b";

  const username = signInForm.querySelector("[name=username]").value;
  const password = signInForm.querySelector("[name=password]").value;

  if (!username || username.length === 0) {
    usernameError.textContent = "Please, enter username.";
    usernameInput.style.borderColor = "red";
    hasError = true;
  }

  if (!password || password.length === 0) {
    passwordError.textContent = "Please, enter password.";
    passwordInput.style.borderColor = "red";
    hasError = true;
  }

  if (hasError) {
    return;
  }

  document.querySelector(".sign-in-overlay").style.display = "block";
  document.querySelector(".sign-in__loader").style.display = "block";

  const res = await fetch(signInForm.action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      username: signInForm.querySelector("[name=username]").value,
      password: signInForm.querySelector("[name=password]").value,
    }),
  });
  const data = await res.json();
  console.log(data);
  if (!data.success) {
    errorMsg.style.display = "flex";
    document.querySelector(".sign-in-overlay").style.display = "none";
    document.querySelector(".sign-in__loader").style.display = "none";
  } else {
    window.location = "/drive";
  }
});
