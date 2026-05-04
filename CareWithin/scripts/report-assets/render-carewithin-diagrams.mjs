/**
 * Rasterizes SVG diagrams to PNG for the CareWithin project report.
 * Called from generate-carewithin-report.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.join(__dirname, "..", "..", "docs", "report-assets");

const W = 900;
const H = 520;

const style = `
  .box { fill: #f8fdfc; stroke: #0f9d8a; stroke-width: 3; rx: 12; }
  .ext { fill: #fff8e6; stroke: #c9a227; stroke-width: 2; rx: 10; }
  .title { font: bold 22px "Segoe UI", Arial, sans-serif; fill: #0f1f1c; }
  .lbl { font: 16px "Segoe UI", Arial, sans-serif; fill: #1a1a1a; }
  .small { font: 13px "Segoe UI", Arial, sans-serif; fill: #444; }
  .arrow { stroke: #0f9d8a; stroke-width: 2.5; fill: none; marker-end: url(#m); }
`;

function wrap(title, body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><marker id="m" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto"><path d="M0,0 L10,3 L0,6 Z" fill="#0f9d8a"/></marker></defs>
  <rect width="100%" height="100%" fill="#ffffff"/>
  <text x="${W / 2}" y="36" text-anchor="middle" class="title">${title}</text>
  <style><![CDATA[${style}]]></style>
  ${body}
</svg>`;
}

const diagrams = [
  {
    file: "fig01-context.png",
    svg: wrap(
      "Figure 1 — Context Diagram (Level 0)",
      `
  <rect class="box" x="320" y="200" width="260" height="100"/>
  <text x="450" y="248" text-anchor="middle" class="lbl">CareWithin</text>
  <text x="450" y="278" text-anchor="middle" class="small">Mobile App (Expo)</text>
  <rect class="ext" x="40" y="210" width="160" height="80"/>
  <text x="120" y="248" text-anchor="middle" class="lbl">End User</text>
  <rect class="ext" x="700" y="210" width="160" height="80"/>
  <text x="780" y="248" text-anchor="middle" class="lbl">OpenFoodFacts</text>
  <rect class="ext" x="360" y="380" width="180" height="70"/>
  <text x="450" y="418" text-anchor="middle" class="lbl">CareWithin API</text>
  <text x="450" y="438" text-anchor="middle" class="small">Express + MongoDB</text>
  <rect class="ext" x="620" y="380" width="200" height="70"/>
  <text x="720" y="418" text-anchor="middle" class="lbl">AsyncStorage</text>
  <text x="720" y="438" text-anchor="middle" class="small">Local device</text>
  <path class="arrow" d="M200 250 L320 250"/>
  <path class="arrow" d="M580 250 L700 250"/>
  <path class="arrow" d="M450 300 L450 380"/>
  <path class="arrow" d="M520 415 L620 415"/>
`,
    ),
  },
  {
    file: "fig02-dfd-level1.png",
    svg: wrap(
      "Figure 2 — Data Flow Diagram (Level 1)",
      `
  <rect class="box" x="60" y="100" width="140" height="56"/><text x="130" y="134" text-anchor="middle" class="lbl">P1 Scan</text>
  <rect class="box" x="240" y="100" width="140" height="56"/><text x="310" y="134" text-anchor="middle" class="lbl">P2 Fetch OFF</text>
  <rect class="box" x="420" y="100" width="140" height="56"/><text x="490" y="134" text-anchor="middle" class="lbl">P3 Score</text>
  <rect class="box" x="600" y="100" width="140" height="56"/><text x="670" y="134" text-anchor="middle" class="lbl">P4 Store</text>
  <rect class="box" x="180" y="240" width="140" height="56"/><text x="250" y="274" text-anchor="middle" class="lbl">P5 Sync</text>
  <rect class="box" x="400" y="240" width="140" height="56"/><text x="470" y="274" text-anchor="middle" class="lbl">P6 UI</text>
  <rect class="ext" x="360" y="380" width="180" height="56"/><text x="450" y="414" text-anchor="middle" class="lbl">D1 History</text>
  <rect class="ext" x="580" y="380" width="180" height="56"/><text x="670" y="414" text-anchor="middle" class="lbl">D2 Profile</text>
  <path class="arrow" d="M200 128 L240 128"/><path class="arrow" d="M380 128 L420 128"/><path class="arrow" d="M560 128 L600 128"/>
  <path class="arrow" d="M670 156 L670 200 L250 200 L250 240"/><path class="arrow" d="M490 156 L490 200 L470 200 L470 240"/>
  <path class="arrow" d="M250 296 L360 408"/><path class="arrow" d="M470 296 L520 408"/>
`,
    ),
  },
  {
    file: "fig03-dfd-level2.png",
    svg: wrap(
      "Figure 3 — Data Flow Diagram (Level 2 — Scan/Result)",
      `
  <rect class="box" x="80" y="110" width="150" height="50"/><text x="155" y="142" text-anchor="middle" class="lbl">Decode barcode</text>
  <rect class="box" x="270" y="110" width="150" height="50"/><text x="345" y="142" text-anchor="middle" class="lbl">GET product JSON</text>
  <rect class="box" x="460" y="110" width="150" height="50"/><text x="535" y="142" text-anchor="middle" class="lbl">Analyze nutrients</text>
  <rect class="box" x="650" y="110" width="150" height="50"/><text x="725" y="142" text-anchor="middle" class="lbl">Allergen match</text>
  <rect class="box" x="300" y="240" width="180" height="50"/><text x="390" y="272" text-anchor="middle" class="lbl">Save history item</text>
  <rect class="box" x="520" y="240" width="180" height="50"/><text x="610" y="272" text-anchor="middle" class="lbl">Navigate result</text>
  <path class="arrow" d="M230 135 L270 135"/><path class="arrow" d="M420 135 L460 135"/><path class="arrow" d="M610 135 L650 135"/>
  <path class="arrow" d="M725 160 L725 200 L390 200 L390 240"/><path class="arrow" d="M390 290 L610 240"/>
`,
    ),
  },
  {
    file: "fig04-flowchart.png",
    svg: wrap(
      "Figure 4 — System Flowchart (Login-to-Scan simplified)",
      `
  <ellipse cx="120" cy="120" rx="70" ry="36" fill="#e8f5f3" stroke="#0f9d8a" stroke-width="2"/>
  <text x="120" y="126" text-anchor="middle" class="lbl">Start</text>
  <rect class="box" x="60" y="200" width="120" height="50"/><text x="120" y="232" text-anchor="middle" class="lbl">Open app</text>
  <polygon points="120,290 180,340 120,390 60,340" fill="#fff8e6" stroke="#c9a227" stroke-width="2"/>
  <text x="120" y="348" text-anchor="middle" class="lbl">Scan?</text>
  <rect class="box" x="260" y="310" width="160" height="50"/><text x="340" y="342" text-anchor="middle" class="lbl">Fetch &amp; score</text>
  <rect class="box" x="480" y="310" width="160" height="50"/><text x="560" y="342" text-anchor="middle" class="lbl">Show result</text>
  <ellipse cx="720" cy="335" rx="70" ry="36" fill="#fdecea" stroke="#c0392b" stroke-width="2"/>
  <text x="720" y="342" text-anchor="middle" class="lbl">End</text>
  <path class="arrow" d="M120 156 L120 200"/><path class="arrow" d="M120 250 L120 290"/>
  <path class="arrow" d="M180 340 L260 335"/><path class="arrow" d="M420 335 L480 335"/><path class="arrow" d="M640 335 L650 335"/>
  <text x="220" y="300" class="small">Yes</text>
`,
    ),
  },
  {
    file: "fig05-usecase.png",
    svg: wrap(
      "Figure 5 — Use Case Diagram (excerpt)",
      `
  <rect x="200" y="80" width="500" height="360" fill="none" stroke="#0f9d8a" stroke-width="2" stroke-dasharray="8 6" rx="16"/>
  <text x="450" y="70" text-anchor="middle" class="small">«system» CareWithin</text>
  <rect class="ext" x="40" y="160" width="120" height="60"/><text x="100" y="196" text-anchor="middle" class="lbl">User</text>
  <ellipse cx="320" cy="180" rx="100" ry="28" fill="#f8fdfc" stroke="#0f9d8a" stroke-width="2"/><text x="320" y="186" text-anchor="middle" class="lbl">Scan product</text>
  <ellipse cx="320" cy="250" rx="100" ry="28" fill="#f8fdfc" stroke="#0f9d8a" stroke-width="2"/><text x="320" y="256" text-anchor="middle" class="lbl">View history</text>
  <ellipse cx="320" cy="320" rx="110" ry="28" fill="#f8fdfc" stroke="#0f9d8a" stroke-width="2"/><text x="320" y="326" text-anchor="middle" class="lbl">Manage profile</text>
  <ellipse cx="560" cy="220" rx="110" ry="28" fill="#f8fdfc" stroke="#0f9d8a" stroke-width="2"/><text x="560" y="226" text-anchor="middle" class="lbl">Mark consumed</text>
  <path class="arrow" d="M160 190 L220 180"/><path class="arrow" d="M160 200 L220 250"/><path class="arrow" d="M160 210 L220 320"/>
`,
    ),
  },
  {
    file: "fig06-er.png",
    svg: wrap(
      "Figure 6 — ER Diagram (logical)",
      `
  <rect class="box" x="80" y="160" width="200" height="120"/>
  <text x="180" y="200" text-anchor="middle" class="lbl">USER</text>
  <text x="180" y="228" text-anchor="middle" class="small">deviceId (PK)</text>
  <text x="180" y="250" text-anchor="middle" class="small">name, email</text>
  <text x="180" y="272" text-anchor="middle" class="small">allergies[]</text>
  <rect class="box" x="520" y="160" width="220" height="140"/>
  <text x="630" y="200" text-anchor="middle" class="lbl">HISTORY_ITEM</text>
  <text x="630" y="228" text-anchor="middle" class="small">id (barcode)</text>
  <text x="630" y="250" text-anchor="middle" class="small">score, tag, calories</text>
  <text x="630" y="272" text-anchor="middle" class="small">consumed, timestamp</text>
  <text x="630" y="294" text-anchor="middle" class="small">details (snapshot)</text>
  <text x="400" y="240" text-anchor="middle" class="lbl">1 — *</text>
  <path class="arrow" d="M280 220 L520 220"/>
`,
    ),
  },
];

export async function renderCareWithinDiagrams(force = false) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const paths = {};
  for (const { file, svg } of diagrams) {
    const out = path.join(OUT_DIR, file);
    if (!force && fs.existsSync(out)) {
      paths[file.replace(".png", "")] = out;
      continue;
    }
    await sharp(Buffer.from(svg)).png().toFile(out);
    paths[file.replace(".png", "")] = out;
  }
  return { dir: OUT_DIR, paths };
}
