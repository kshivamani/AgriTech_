const { Router } = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { authenticate } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = Router();
const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  location: user.location,
  farmName: user.farmName,
  active: user.active,
});
const issueToken = (user) =>
  jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const { name, email, password, role, phone, location, farmName } = req.body;
    if (!name?.trim() || !email?.trim() || !password)
      return res
        .status(400)
        .json({ message: "Name, email, and password are required." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return res.status(400).json({ message: "Enter a valid email address." });
    if (password.length < 8)
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters." });
    if (role && !["farmer", "customer", "landowner"].includes(role))
      return res.status(400).json({ message: "Choose a valid account type." });

    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 12),
      role: role || "customer",
      phone,
      location,
      farmName,
    });
    return res
      .status(201)
      .json({ token: issueToken(user), user: publicUser(user) });
  }),
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password)
      return res
        .status(400)
        .json({ message: "Email and password are required." });
    const user = await User.findOne({
      email: email,
    }).select("+password");
    if (
      !user ||
      !user.active ||
      !(await bcrypt.compare(password, user.password))
    ) {
      return res
        .status(401)
        .json({ message: "Email or password is incorrect." });
    }

    return res.json({ token: issueToken(user), user: publicUser(user) });
  }),
);

router.get("/me", authenticate, (req, res) =>
  res.json({ user: publicUser(req.user) }),
);

router.patch(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const editable = ["name", "phone", "location", "farmName"];
    for (const key of editable) {
      if (req.body[key] !== undefined)
        req.user[key] = String(req.body[key]).trim();
    }
    await req.user.save();
    return res.json({ user: publicUser(req.user) });
  }),
);

module.exports = router;
