const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const usersRouter = require("./routes/users");
const authRouter = require("./routes/auth");

/** Set in catch if connect fails — surfaced on /health (message only, no secrets). */
let lastMongoError = "";

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/health", (_req, res) => {
  const db =
    mongoose.connection.readyState === 1
      ? "connected"
      : mongoose.connection.readyState === 2
        ? "connecting"
        : "disconnected";
  const body = { ok: true, db };
  if (db !== "connected" && lastMongoError) {
    body.mongoError = lastMongoError;
  }
  res.json(body);
});

app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);

const PORT = Number(process.env.PORT) || 3000;
const rawUri =
  (process.env.MONGODB_URI || "").trim() ||
  "mongodb://127.0.0.1:27017/carewithin";

function normalizeMongoUri(uri) {
  if (
    uri.includes("mongodb://") &&
    uri.includes("mongodb+srv://") &&
    uri.indexOf("mongodb+srv://") > uri.indexOf("mongodb://")
  ) {
    const i = uri.indexOf("mongodb+srv://");
    console.warn(
      "[carewithin] MONGODB_URI looked concatenated; using Atlas part only.",
    );
    return uri.slice(i).trim();
  }
  return uri;
}

const MONGODB_URI = normalizeMongoUri(rawUri);

/** Atlas often copies `...mongodb.net/?opts` — insert default DB name without dropping userinfo. */
function ensureDefaultDbInSrv(uri) {
  if (/\.mongodb\.net\/\?/.test(uri)) {
    return uri.replace(/\.mongodb\.net\/\?/, ".mongodb.net/carewithin?");
  }
  if (/\.mongodb\.net\/$/.test(uri)) {
    return `${uri.replace(/\/$/, "")}/carewithin`;
  }
  return uri;
}

const MONGODB_URI_FINAL = ensureDefaultDbInSrv(MONGODB_URI);

async function start() {
  lastMongoError = "";
  try {
    await mongoose.connect(MONGODB_URI_FINAL, {
      serverSelectionTimeoutMS: 15_000,
    });
    console.log(`[carewithin] connected to MongoDB`);
  } catch (err) {
    lastMongoError = err.message;
    console.error(`[carewithin] MongoDB connection failed: ${err.message}`);
    console.error(
      `[carewithin] hints: Atlas → Network Access (your IP or 0.0.0.0/0 for tests); Database Access (user/password); URI must match Atlas "Connect" string.`,
    );
    console.error(
      `[carewithin] starting API anyway; writes will fail until DB is up`,
    );
  }

  app.listen(PORT, () => {
    console.log(`[carewithin] API listening on http://localhost:${PORT}`);
  });
}

start();
