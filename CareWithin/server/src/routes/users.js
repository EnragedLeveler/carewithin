const express = require("express");
const User = require("../models/User");

const router = express.Router();

// Find or create a user document for a given deviceId.
async function getOrCreateUser(deviceId) {
  let user = await User.findOne({ deviceId });
  if (!user) {
    user = await User.create({ deviceId });
  }
  return user;
}

// GET /api/users/:deviceId  — fetch full profile (incl. history)
router.get("/:deviceId", async (req, res) => {
  try {
    const user = await getOrCreateUser(req.params.deviceId);
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/users/:deviceId  — upsert profile fields (name, email, allergies)
router.put("/:deviceId", async (req, res) => {
  try {
    const { name, email, allergies } = req.body ?? {};
    const update = {};
    if (typeof name === "string") update.name = name;
    if (typeof email === "string") update.email = email;
    if (Array.isArray(allergies)) {
      update.allergies = allergies
        .map((a) => String(a).trim().toLowerCase())
        .filter(Boolean);
    }

    const user = await User.findOneAndUpdate(
      { deviceId: req.params.deviceId },
      { $set: update, $setOnInsert: { deviceId: req.params.deviceId } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/users/:deviceId/history  — add (or upsert) a scan
router.post("/:deviceId/history", async (req, res) => {
  try {
    const item = req.body ?? {};
    if (!item.id) {
      return res.status(400).json({ error: "history item requires `id`" });
    }
    const enriched = {
      ...item,
      timestamp: item.timestamp ?? Date.now(),
      consumed: !!item.consumed,
    };

    // Replace any existing entry with the same scan id (latest wins) and prepend.
    const user = await getOrCreateUser(req.params.deviceId);
    user.history = [
      enriched,
      ...user.history.filter((h) => h.id !== enriched.id),
    ];
    await user.save();
    res.json(user.history);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/users/:deviceId/history/:itemId  — update flags (e.g. consumed)
router.patch("/:deviceId/history/:itemId", async (req, res) => {
  try {
    const user = await User.findOne({ deviceId: req.params.deviceId });
    if (!user) return res.status(404).json({ error: "user not found" });

    const item = user.history.find((h) => h.id === req.params.itemId);
    if (!item) return res.status(404).json({ error: "history item not found" });

    if (typeof req.body?.consumed === "boolean") {
      item.consumed = req.body.consumed;
      item.consumedAt = req.body.consumed ? Date.now() : null;
    }
    await user.save();
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/users/:deviceId/history  — clear all history
router.delete("/:deviceId/history", async (req, res) => {
  try {
    const user = await User.findOneAndUpdate(
      { deviceId: req.params.deviceId },
      { $set: { history: [] } },
      { new: true },
    );
    res.json(user?.history ?? []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
