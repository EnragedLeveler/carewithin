/**
 * Expo CLI hardcodes a 10s ngrok connect timeout; on Windows / slow networks /
 * Expo shared tunnel load, `expo start --tunnel` often fails with:
 *   CommandError: ngrok tunnel took too long to connect.
 *
 * @expo/cli is nested under `expo`, so patch-package cannot target it reliably.
 * This runs on postinstall and bumps the timeout (idempotent).
 */
const fs = require("fs");
const path = require("path");

const TIMEOUT_SECONDS = 90;
const root = path.join(__dirname, "..");
const candidates = [
  path.join(
    root,
    "node_modules",
    "expo",
    "node_modules",
    "@expo",
    "cli",
    "build",
    "src",
    "start",
    "server",
    "AsyncNgrok.js",
  ),
  path.join(
    root,
    "node_modules",
    "@expo",
    "cli",
    "build",
    "src",
    "start",
    "server",
    "AsyncNgrok.js",
  ),
];

const replacement = `const TUNNEL_TIMEOUT = ${TIMEOUT_SECONDS} * 1000;`;
const pattern = /const TUNNEL_TIMEOUT = \d+ \* 1000;/;

for (const file of candidates) {
  if (!fs.existsSync(file)) continue;
  const src = fs.readFileSync(file, "utf8");
  if (!pattern.test(src)) continue;

  const next = src.replace(pattern, replacement);
  if (next !== src) {
    fs.writeFileSync(file, next, "utf8");
    console.log(
      `[patch-expo-ngrok-timeout] Set ngrok TUNNEL_TIMEOUT to ${TIMEOUT_SECONDS}s (${path.relative(root, file)})`,
    );
    process.exit(0);
  }

  if (src.includes(`const TUNNEL_TIMEOUT = ${TIMEOUT_SECONDS} * 1000`)) {
    process.exit(0);
  }
}

console.warn(
  "[patch-expo-ngrok-timeout] AsyncNgrok.js not found — skip (install dependencies first)",
);
