const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const router = express.Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/signup  — create / update account for this device (stored in MongoDB)
router.post("/signup", async (req, res) => {
  try {
    const { deviceId, name, email, allergies, password } = req.body ?? {};

    if (!deviceId || typeof deviceId !== "string") {
      return res.status(400).json({ error: "deviceId is required" });
    }
    const trimmedName = typeof name === "string" ? name.trim() : "";
    const trimmedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!trimmedName) {
      return res.status(400).json({ error: "name is required" });
    }
    if (!trimmedEmail || !EMAIL_RE.test(trimmedEmail)) {
      return res.status(400).json({ error: "valid email is required" });
    }

    const allergyList = Array.isArray(allergies)
      ? allergies
          .map((a) => String(a).trim().toLowerCase())
          .filter(Boolean)
      : [];

    const dup = await User.findOne({
      email: trimmedEmail,
      deviceId: { $ne: deviceId },
    }).lean();
    if (dup) {
      return res
        .status(409)
        .json({ error: "That email is already registered on another device." });
    }

    let passwordHash = "";
    if (password != null && String(password).length > 0) {
      if (String(password).length < 6) {
        return res
          .status(400)
          .json({ error: "password must be at least 6 characters or left empty" });
      }
      passwordHash = await bcrypt.hash(String(password), 10);
    }

    const update = {
      name: trimmedName,
      email: trimmedEmail,
      allergies: allergyList,
      registeredAt: new Date(),
    };
    if (passwordHash) {
      update.passwordHash = passwordHash;
    }

    const user = await User.findOneAndUpdate(
      { deviceId },
      { $set: update, $setOnInsert: { deviceId } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    res.json(user.toJSON());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
