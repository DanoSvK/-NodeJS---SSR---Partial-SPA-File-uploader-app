const passport = require("passport");
const { Router } = require("express");
const bcrypt = require("bcryptjs");
const authRouter = Router();
const controller = require("../controllers/dbController");
const AppError = require("../middlewares/errorMiddleware").AppError;
const pool = require("../db/pool");

// If "/" route is accessed, redirect to "/drive" ("/drive" enforces login)
authRouter.get("/", (req, res) => {
  res.redirect("/drive");
});

// Check if username/email is already taken on every sign-up input
authRouter.get("/sign-up/check-username-input", controller.getUserByUsername);
authRouter.get("/sign-up/check-email-input", controller.getUserByEmail);

// Sign-in
authRouter.get("/sign-in", (req, res) => {
  if (req.isAuthenticated()) {
    res.redirect("/drive");
  } else {
    res.render("sign-in", { title: "Sign in" });
  }
});

// Sign-up
authRouter.get("/sign-up", (req, res) => {
  if (req.isAuthenticated()) {
    return res.redirect("/drive");
  }

  res.render("sign-up", {
    title: "Sign up",
    error: null,
    values: {}, // empty form initially
  });
});

// POST /sign-up
authRouter.post("/sign-up", async (req, res) => {
  try {
    const hashedPassword = await bcrypt.hash(req.body.password, 10);

    await pool.query(
      "INSERT INTO users (username, email, password) VALUES ($1, $2, $3)",
      [req.body.username, req.body.email, hashedPassword]
    );

    res.redirect("/sign-in");
  } catch (err) {
    res.status(400).render("sign-up", {
      title: "Sign up",
      error: "That username or email is already taken.",
      values: req.body, // repopulate with what user typed - empty valus object need to be initialized in GET sign-up route
    });
  }
});

// Log-in
authRouter.post("/sign-in", (req, res, next) => {
  passport.authenticate("local", (err, user, info) => {
    // A. Handle server-side errors
    if (err) {
      return next(new AppError("Something went wrong", 500));
    }

    // B. Handle authentication failure (no user found)
    if (!user) {
      // 'info' contains the message from the passport strategy, e.g., 'Incorrect password.'
      return res.status(401).json({ success: false, message: info.message });
    }

    // C. Handle successful authentication
    req.logIn(user, (err) => {
      if (err) {
        return next(new AppError("Something went wrong", 500));
      }
      // Send a successful JSON response
      res.status(200).json({ success: true, message: "Login successful" });
    });
  })(req, res, next);
});

// Log-out
authRouter.post("/sign-out", (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy((err) => {
      if (err) return next(err);
      res.clearCookie("connect.sid"); // Make sure this matches the session cookie name
      res.redirect("/sign-in");
    });
  });
});

module.exports = authRouter;
