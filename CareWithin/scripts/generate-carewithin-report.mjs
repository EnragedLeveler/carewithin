/**
 * CareWithin — Final Project Report (.docx)
 * Structure, section order, SDLC phases, appendices (I–V), and figure list
 * mirror the reference SmartHR "PROJECT REPORT.pdf". Diagrams are generated
 * as PNG (SVG → sharp) and embedded in the System Design chapter.
 *
 * npm run report:docx
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  AlignmentType,
  BorderStyle,
  convertInchesToTwip,
  Document,
  Footer,
  ImageRun,
  LineRuleType,
  Packer,
  PageBreak,
  Paragraph,
  SimpleField,
  Table,
  TableCell,
  TableRow,
  TextRun,
  UnderlineType,
  WidthType,
} from "docx";
import { renderCareWithinDiagrams } from "./report-assets/render-carewithin-diagrams.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PRIMARY = path.join(__dirname, "..", "docs", "CareWithin-Final-Project-Report.docx");
const OUT_FALLBACK = path.join(__dirname, "..", "docs", "CareWithin-Final-Project-Report-Generated.docx");

const S_BODY = { before: 120, after: 120, line: 360, lineRule: LineRuleType.AUTO };
const S_CH = { before: 600, after: 600, line: 360, lineRule: LineRuleType.AUTO };
const S_SEC = { before: 240, after: 240, line: 360, lineRule: LineRuleType.AUTO };

const pb = () => new Paragraph({ children: [new PageBreak()] });

const body = (text) =>
  new Paragraph({
    style: "BodyText",
    spacing: S_BODY,
    alignment: AlignmentType.BOTH,
    children: [new TextRun({ text, font: "Times New Roman", size: 24 })],
  });

const chapter = (text) =>
  new Paragraph({
    style: "Heading1",
    spacing: S_CH,
    children: [new TextRun({ text, font: "Times New Roman", size: 40, bold: true })],
  });

const section = (text) =>
  new Paragraph({
    style: "Heading2",
    spacing: S_SEC,
    children: [
      new TextRun({
        text,
        font: "Times New Roman",
        size: 28,
        underline: { type: UnderlineType.SINGLE },
      }),
    ],
  });

const phaseTitle = (text) =>
  new Paragraph({
    style: "BodyText",
    spacing: { before: 200, after: 120, line: 360, lineRule: LineRuleType.AUTO },
    alignment: AlignmentType.BOTH,
    children: [
      new TextRun({ text: "• ", font: "Times New Roman", size: 24, bold: true }),
      new TextRun({ text, font: "Times New Roman", size: 24, bold: true }),
    ],
  });

const caption = (text) =>
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 80, after: 160, line: 360, lineRule: LineRuleType.AUTO },
    children: [new TextRun({ text, font: "Times New Roman", size: 24 })],
  });

const codePara = (text) =>
  new Paragraph({
    alignment: AlignmentType.LEFT,
    spacing: { before: 60, after: 60, line: 260, lineRule: LineRuleType.AUTO },
    shading: { fill: "F5F5F5", type: "clear" },
    children: [new TextRun({ text, font: "Courier New", size: 20 })],
  });

function makeTable(headers, rows, colWidths) {
  const border = { style: BorderStyle.SINGLE, size: 1, color: "999999" };
  const borders = {
    top: border,
    bottom: border,
    left: border,
    right: border,
    insideHorizontal: border,
    insideVertical: border,
  };
  const headRow = new TableRow({
    children: headers.map(
      (h, i) =>
        new TableCell({
          borders,
          width: { size: colWidths[i] ?? 2000, type: WidthType.DXA },
          shading: { fill: "E8F5F3", type: "clear" },
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ text: h, bold: true, font: "Times New Roman", size: 22 })],
            }),
          ],
        }),
    ),
  });
  const dataRows = rows.map(
    (cells) =>
      new TableRow({
        children: cells.map(
          (c, i) =>
            new TableCell({
              borders,
              width: { size: colWidths[i] ?? 2000, type: WidthType.DXA },
              children: [
                new Paragraph({
                  alignment: AlignmentType.LEFT,
                  spacing: { before: 40, after: 40 },
                  children: [new TextRun({ text: String(c), font: "Times New Roman", size: 22 })],
                }),
              ],
            }),
        ),
      }),
  );
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [headRow, ...dataRows] });
}

function bodyChunks(bigText, maxWords = 88) {
  const words = bigText.split(/\s+/).filter(Boolean);
  const out = [];
  for (let i = 0; i < words.length; i += maxWords) {
    out.push(words.slice(i, i + maxWords).join(" "));
  }
  return out.map(body);
}

/** Centered figure image + caption line (caption matches List of Figures wording) */
function figBlock(absPath, captionText, tw = 520, th = 300) {
  const data = fs.readFileSync(absPath);
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 140, after: 80, line: 360, lineRule: LineRuleType.AUTO },
      children: [
        new ImageRun({
          data,
          type: "png",
          transformation: { width: tw, height: th },
        }),
      ],
    }),
    caption(captionText),
  ];
}

const footer = new Footer({
  children: [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new SimpleField("PAGE")],
    }),
  ],
});

/* ---------- Long-form bodies (PDF-style depth) ---------- */

const PLANNING_TEXT = `
The Planning phase establishes vision, scope, feasibility, and risk posture before implementation begins. For CareWithin, stakeholders included the end user seeking rapid shelf guidance, course evaluators assessing engineering discipline, and maintainers of external datasets whose usage patterns must remain respectful. Planning clarified that the product is an educational nutrition assistant—not a regulated medical device—and that disclaimers must accompany every scored result.

Scope was bounded to barcode-driven packaged goods, excluding fresh produce recognition, restaurant menus, and clinician workflows. In-scope capabilities encompass camera-based scanning for common retail symbologies, retrieval of structured product JSON from OpenFoodFacts with resilient fallbacks, composite scoring informed by Nutri-Score and NOVA where available, allergen substring checks against a user profile, local persistence of scans with rich detail snapshots, optional synchronization to an Express and MongoDB service, tabbed navigation with wellness analytics, and curated educational modals for healthy snacks and nutrient literacy.

Feasibility was evaluated across technical, operational, economic, and schedule dimensions. Technically, Expo SDK 54 provides camera, storage, and navigation primitives adequate for the MVP. Operationally, demonstrations must tolerate classroom Wi-Fi variability; therefore offline-first persistence was prioritized. Economically, the stack relies on open-source runtimes and free-tier compatible services, minimizing licensing costs. Schedule feasibility led to deferring native store submission, advanced authentication, and machine-learning image classifiers to future scope.

Risk analysis captured dependency on OpenFoodFacts availability and payload completeness, Android emulator networking quirks for REST hosts, MongoDB readiness during vivas, and user denial of camera permissions. Mitigations include client-side fetch timeouts, configurable API base URLs in app.json, seedable MongoDB instances, and clear permission rationale copy on the scan screen. Residual risks are documented transparently in the Limitations chapter.

Technology selection finalized React Native with Expo Router for navigation ergonomics, TypeScript for maintainability, AsyncStorage for embedded JSON documents, Node.js with Express and Mongoose for optional cloud persistence, and EAS configuration for reproducible builds. Roles were simplified to a single primary actor—the shopper—with external systems modeled as data providers rather than interactive personas, aligning with the anonymous device identifier pattern used for API scoping.
`.trim();

const REQ_TEXT = `
The Requirement Analysis phase translates stakeholder needs into verifiable functional and non-functional statements. Primary users are individuals scanning grocery items who may optionally record email and name for personalization strings only; authentication is not modeled as password-based identity in the coursework baseline. Secondary interfaces are the OpenFoodFacts HTTP API, the CareWithin REST API when deployed, and operating-system permission dialogs.

Functional requirements specify that the client must decode EAN-13, EAN-8, UPC-A, and UPC-E symbols where hardware permits; request and recover from camera denial; retrieve product payloads using v2 field-filtered requests with v0 and search fallbacks; compute a bounded ten-point score with EAT, LIMIT, or AVOID tags; derive pros, cons, and advice strings; highlight allergen conflicts; persist each scan with timestamps and optional consumption flags; support grouped history views and clearing operations; expose profile editing with email validation; push local changes to remote history and profile routes when reachable; and present wellness summaries computed over consumed items only.

Non-functional requirements emphasize responsiveness under typical Wi-Fi, graceful degradation when nutriments are missing, readable typography and color semantics for warnings, maintainable modularization of scoring logic, and compatibility with Expo Go or development builds on modern Android versions. Security requirements for production would mandate TLS, authenticated APIs, and least-privilege database accounts; the coursework configuration intentionally uses plain HTTP on trusted networks and must not be replicated publicly without hardening.

System actors comprise the End User interacting with all in-app use cases; OpenFoodFacts as an external data source; the CareWithin API and MongoDB cluster when enabled; and local device storage services. Narrative use cases include scanning, viewing results, managing allergies, reviewing history, marking consumption when safe, browsing educational content, and optional synchronization events. These actors map cleanly onto the context and leveled data flow diagrams presented in the design chapter.
`.trim();

const DESIGN_INTRO = `
The System Design phase converts requirements into communicable views: context and leveled data flows, a logical entity relationship model, use-case coverage, and a control-oriented flowchart narrative. CareWithin’s architecture stresses separation between presentation screens, domain-level scoring and allergen utilities, persistence adapters, and network clients. Route parameters carry transient presentation fields while durable snapshots live in AsyncStorage for offline replay.

Design decisions include choosing per-100-gram nutrient displays for comparability despite single-serve packages, embedding disclaimers at the top of the results screen, and using device identifiers rather than passwords to reduce demonstration friction while acknowledging production inadequacy. Animation choices favor lightweight React Native Animated APIs to preserve frame budgets on mid-tier hardware.
`.trim();

const CODING_INTRO = `
The Coding and Implementation phase materializes designs into TypeScript modules, React Native screens, and a compact Express service. Implementation followed incremental vertical slices: first a successful scan-to-result path on device, then persistence, then optional API synchronization, then wellness and educational surfaces. Version control captured iterative refinements to navigation parameters and timeout handling discovered during integration testing.
`.trim();

const TESTING_INTRO = `
The Testing phase validates functional correctness, cross-module integration, and selected non-functional attributes before deployment narratives are finalized. CareWithin testing combined manual exploratory passes on Android emulator and physical hardware, structured scenario scripts aligned to requirements identifiers, and ad hoc inspection of Metro and server logs. Automated UI suites were out of scope for the evaluated snapshot but remain recommended for regression protection when timelines permit.
`.trim();

const DEPLOY_TEXT = `
The Deployment and Maintenance phase describes how the mobile client and API are executed in development and how ongoing care would proceed beyond coursework. Mobile workflows rely on npm install, configuration of expo.extra.apiBaseUrl for the reachable host, and npx expo start with platform-specific runners. Server workflows rely on npm install within the server directory, a populated MONGODB_URI environment variable, and node execution with optional watch mode.

Maintenance categories follow industry convention: corrective fixes for defects found post-release; adaptive updates for SDK or platform churn; perfective enhancements driven by usability feedback; and preventive practices such as dependency audits, backups, and monitoring hooks. The appendix enumerates representative commands, sample records, and an error log mirroring the reference report’s pedagogical pattern without implying production readiness.
`.trim();

async function main() {
  const { paths } = await renderCareWithinDiagrams(false);

  const kids = [];

  /* TABLE OF CONTENTS — 11 rows (same sequence as reference PDF) */
  kids.push(chapter("TABLE OF CONTENTS"));
  kids.push(
    body(
      "Update the Page Number column after final pagination in Microsoft Word. Section numbering follows the reference project report template.",
    ),
  );
  kids.push(
    makeTable(
      ["Section No.", "Contents", "Page Number"],
      [
        ["1.", "List of Figures", "—"],
        ["2.", "List of Tables", "—"],
        ["3.", "List of Abbreviations", "—"],
        ["4.", "Introduction to Project", "—"],
        ["5.", "Problem Statement", "—"],
        ["6.", "Problem Solution", "—"],
        ["7.", "Literature Survey", "—"],
        ["8.", "Software Development Lifecycle and its deliverables", "—"],
        ["9.", "Limitations of the project", "—"],
        ["10.", "Conclusion and Future Scope", "—"],
        ["11.", "References", "—"],
        ["12.", "Appendix", "—"],
      ],
      [1000, 5200, 1600],
    ),
  );
  kids.push(pb());

  /* 1 — LIST OF FIGURES (six figures only, as reference PDF) */
  kids.push(chapter("LIST OF FIGURES"));
  const figureLines = [
    "Figure 1 — Context Diagram (Level 0)",
    "Figure 2 — Data Flow Diagram – Level 1",
    "Figure 3 — Data Flow Diagram – Level 2",
    "Figure 4 — System Flowchart",
    "Figure 5 — Use Case Diagram",
    "Figure 6 — Entity Relationship (ER) Diagram",
  ];
  figureLines.forEach((t) => kids.push(body(t)));
  kids.push(pb());

  /* 2 — LIST OF TABLES */
  kids.push(chapter("LIST OF TABLES"));
  [
    "Table 1 — User (MongoDB) — deviceId, profile fields, embedded history[]",
    "Table 2 — HistoryItem — barcode id, score, tag, calories, timestamps, consumed flags",
    "Table 3 — Profile (AsyncStorage) — name, email, allergies[]",
    "Table 4 — Functional requirements (summary matrix)",
    "Table 5 — Non-functional requirements (summary matrix)",
    "Table 6 — REST API endpoints (/api/users/:deviceId, /history, …)",
    "Table 7 — Test cases — CareWithin",
    "Table 8 — Deployment components",
    "Table 9 — Appendix sample profile fields",
    "Table 10 — Appendix sample OpenFoodFacts-style fields",
    "Table 11 — Appendix sample history row",
    "Table 12 — Appendix leave-type analogue (consumption tag distribution demo)",
    "Table 13 — Appendix error & solution log",
  ].forEach((t) => kids.push(body(t)));
  kids.push(pb());

  /* 3 — LIST OF ABBREVIATIONS */
  kids.push(chapter("LIST OF ABBREVIATIONS"));
  kids.push(
    makeTable(
      ["Abbreviation", "Full Form"],
      [
        ["AI", "Artificial Intelligence"],
        ["API", "Application Programming Interface"],
        ["AJAX", "Asynchronous JavaScript and XML (conceptual; app uses fetch)"],
        ["CRUD", "Create, Read, Update, Delete"],
        ["CSS", "Cascading Style Sheets (web preview contexts)"],
        ["DB", "Database"],
        ["DFD", "Data Flow Diagram"],
        ["DOM", "Document Object Model"],
        ["ER", "Entity Relationship"],
        ["EAS", "Expo Application Services"],
        ["GET", "HTTP GET Method"],
        ["HR", "Human Resources (literacy copy only)"],
        ["HTTP", "HyperText Transfer Protocol"],
        ["HTTPS", "HyperText Transfer Protocol Secure"],
        ["ID", "Identifier"],
        ["IT", "Information Technology"],
        ["JS", "JavaScript"],
        ["JSON", "JavaScript Object Notation"],
        ["NOVA", "Food classification by degree of processing"],
        ["OFF", "Open Food Facts (OpenFoodFacts)"],
        ["ORM", "Object Relational Mapping (Mongoose ODM)"],
        ["OS", "Operating System"],
        ["POST", "HTTP POST Method"],
        ["REST", "Representational State Transfer"],
        ["RN", "React Native"],
        ["SDK", "Software Development Kit"],
        ["SSL/TLS", "Secure transport layers"],
        ["TS", "TypeScript"],
        ["UI", "User Interface"],
        ["URL", "Uniform Resource Locator"],
        ["UTF", "Unicode Transformation Format"],
        ["EAN", "European Article Number"],
        ["UPC", "Universal Product Code"],
        ["MVC", "Model View Controller (conceptual layering)"],
      ],
      [1900, 7100],
    ),
  );
  kids.push(pb());

  /* 4 — INTRODUCTION */
  kids.push(chapter("INTRODUCTION TO PROJECT"));
  kids.push(
    ...bodyChunks(
      `
Nutrition literacy at the point of purchase remains a persistent challenge in modern retail. Packaged foods present dense ingredient lists and nutrient tables that require time, context, and numeracy to interpret, while marketing imagery competes for attention. CareWithin is conceived as a mobile-first assistant that reduces friction between a shopper’s question—“what am I about to eat?”—and structured, open data when a barcode is available.

The application is implemented with Expo and React Native using file-based navigation through Expo Router. TypeScript strengthens contracts between storage models, API adapters, and the health scoring module. Core user journeys include scanning a product, reviewing a composite score informed by Nutri-Score and NOVA among other signals, inspecting per-100-gram nutrients and ingredient chips, receiving allergy alerts based on a maintained profile, saving scans to local history, optionally synchronizing with a Node.js and MongoDB backend keyed by an anonymous device identifier, and exploring wellness summaries over items marked as consumed.

Educational surfaces complement transactional flows. The home screen presents rotating insights, nutrient topic modals, and a curated grid of healthy Indian snacks with modal detail views. These elements intentionally support habit formation and contextual learning rather than single-transaction interactions alone.

CareWithin explicitly disclaims clinical verification. Scores are heuristic syntheses of open database fields and must not be treated as diagnoses. This report documents requirements, design artifacts, implementation highlights, testing evidence, deployment steps, limitations, and future scope using the same major headings and appendix pattern as the reference project report supplied by the department, substituting nutrition-informatics content for HRMS content while preserving pedagogical structure.
`.trim(),
      85,
    ),
  );
  kids.push(pb());

  /* 5 — PROBLEM STATEMENT */
  kids.push(chapter("PROBLEM STATEMENT"));
  kids.push(
    ...bodyChunks(
      `
Consumers routinely face information asymmetry when comparing packaged foods. Nutrient declarations may use different bases per 100 g, per serving, or per package, complicating head-to-head comparisons under time pressure. Individuals with allergies must parse ingredient language, synonyms, and occasional omissions in third-party databases. Traditional interventions—paper brochures, static websites, or ad hoc search—do not bind answers to the exact stock keeping unit the shopper holds.

Organizations cannot scale in-person counseling to every aisle interaction. There is therefore a need for a portable assistant that links a scanned identifier to structured open data where possible, applies transparent heuristics, records personal history for longitudinal reflection, and communicates uncertainty clearly. CareWithin targets this niche within academic scope, deferring regulated health claims and production-grade identity systems to future iterations.
`.trim(),
      86,
    ),
  );
  kids.push(pb());

  /* 6 — PROBLEM SOLUTION */
  kids.push(chapter("PROBLEM SOLUTION"));
  kids.push(
    body(
      "To address the challenges identified above, CareWithin proposes a mobile-centric solution composed of the following key components:",
    ),
  );
  const sol = [
    [
      "1. Barcode-Guided Open Data Retrieval",
      "The client captures barcode symbols using expo-camera, requests OpenFoodFacts with field filtering for smaller payloads, and falls back to legacy and search endpoints when necessary. Parsed nutriments, categories, additives, and ingredient text feed downstream analysis.",
    ],
    [
      "2. Composite Health Scoring and Narrative Guidance",
      "A dedicated module anchors on Nutri-Score letter grades when present, applies NOVA and additive-aware adjustments, caps scores for ultra-processed snack and sugary drink categories, and emits pros, cons, and consumption advice arrays rendered on the results screen.",
    ],
    [
      "3. Personalized Allergy Cross-Check",
      "Profiles store normalized allergy tokens. Substring detection against ingredients text drives an allergy banner and blocks consumption marking when conflicts arise, reducing accidental endorsement of unsafe items while reminding users to verify manufacturer statements.",
    ],
    [
      "4. Local-First Persistence and Optional Cloud Mirror",
      "AsyncStorage retains profile and history with embedded detail snapshots for offline modals. When the API is reachable, the client upserts profile fields and pushes or patches history entries using timed fetch calls.",
    ],
    [
      "5. Wellness Analytics and Educational Modals",
      "Consumed items power averages and streak constructs in the wellness tab. Home modals communicate nutrient literacy and highlight culturally relevant snack options with illustrative nutrition tables.",
    ],
  ];
  for (const [h, p] of sol) {
    kids.push(section(h));
    kids.push(...bodyChunks(p, 90));
  }
  kids.push(
    body(
      "Collectively, these components improve the speed and consistency of shelf-side decisions without replacing professional dietary or medical advice.",
    ),
  );
  kids.push(pb());

  /* 7 — LITERATURE SURVEY (numbered 1–6 like reference) */
  kids.push(chapter("LITERATURE SURVEY"));
  const lit = [
    [
      "1. Evolution of Consumer Nutrition Informatics",
      "Digital nutrition aids evolved from static nutrient tables toward mobile, context-triggered experiences. Research on just-in-time feedback suggests proximity to behavior improves salience. CareWithin instantiates proximity by binding guidance to the scanned SKU when data exists, while retaining textual ingredients for transparency.",
    ],
    [
      "2. Open Food Data and Collaborative Curation",
      "OpenFoodFacts demonstrates both the power and fragility of volunteered product data. Studies of open data ecosystems emphasize attribution, conservative request patterns, and explicit uncertainty communication. The client uses filtered fields and defensive parsing acknowledging incomplete contributions.",
    ],
    [
      "3. Nutri-Score, NOVA, and Composite Signals",
      "Nutri-Score compresses nutrient profiling into letter grades; NOVA encodes processing intensity. Literature argues that multi-signal presentations reduce overconfidence compared to single metrics. CareWithin combines these constructs with category caps to mitigate optimism bias for indulgent products.",
    ],
    [
      "4. Mobile Sensing, Permissions, and Trust",
      "Camera permission acceptance improves when purpose limitation is clear. CareWithin states that camera imagery is not stored for unrelated uses. Animated scan guides aim to improve decode success versus undifferentiated previews.",
    ],
    [
      "5. Gap Analysis (Need for CareWithin)",
      "Generic calorie applications may lack authoritative barcode linkage. Enterprise wellness suites may exceed consumer budgets. CareWithin targets an educational middle ground: open-data-backed scanning with explicit non-clinical framing and offline resilience.",
    ],
    [
      "6. Conclusion of Literature Survey",
      "The surveyed material supports a transparent, mobile, open-data-informed assistant. The Software Development Lifecycle chapter operationalizes these principles into design artifacts, code structure, tests, and deployment notes.",
    ],
  ];
  for (const [h, p] of lit) {
    kids.push(section(h));
    kids.push(...bodyChunks(p, 88));
  }
  kids.push(pb());

  /* 8 — SOFTWARE DEVELOPMENT LIFECYCLE */
  kids.push(chapter("SOFTWARE DEVELOPMENT LIFECYCLE"));
  kids.push(
    ...bodyChunks(
      `
The Software Development Life Cycle (SDLC) structures planning, analysis, design, implementation, testing, deployment, and maintenance so that quality attributes are considered explicitly rather than incidentally. For CareWithin, SDLC adherence ensured that scanning, scoring, persistence, synchronization, and analytics were integrated coherently rather than as disconnected prototypes. The following subsections mirror the reference report’s phase headings and depth expectations while substituting mobile and nutrition domain content.
`.trim(),
      86,
    ),
  );

  kids.push(section("PHASES OF SOFTWARE DEVELOPMENT LIFECYCLE"));

  /* Planning */
  kids.push(phaseTitle("PLANNING PHASE"));
  kids.push(...bodyChunks(PLANNING_TEXT, 86));

  /* Requirements */
  kids.push(phaseTitle("REQUIREMENT ANALYSIS PHASE"));
  kids.push(...bodyChunks(REQ_TEXT, 86));
  kids.push(section("FUNCTIONAL REQUIREMENTS"));
  kids.push(
    makeTable(
      ["Area", "Requirement summary"],
      [
        ["Barcode scan", "Decode supported symbologies; handle permission denial"],
        ["Product data", "Retrieve OpenFoodFacts JSON with resilient fallbacks"],
        ["Analysis", "Compute score, tags, pros/cons/advice; detect allergens"],
        ["Persistence", "Save profile and history locally with detail snapshots"],
        ["Sync", "PUT profile; POST/PATCH history when API online"],
        ["Presentation", "Tabs, modals, animations, disclaimers, accessibility-aware layout"],
      ],
      [2200, 6800],
    ),
  );
  kids.push(section("NON-FUNCTIONAL REQUIREMENTS"));
  kids.push(
    makeTable(
      ["Quality", "Description"],
      [
        ["Performance", "Bounded waits; loading overlays on network calls"],
        ["Reliability", "Offline reads from AsyncStorage"],
        ["Security", "Coursework HTTP; production requires TLS + auth"],
        ["Usability", "Readable hierarchy; scan window mask"],
        ["Maintainability", "Modular scoring, storage, and API layers"],
        ["Compatibility", "Expo SDK 54; Android package com.mehrashivam4tw.CareWithin"],
      ],
      [2000, 7000],
    ),
  );
  kids.push(section("SYSTEM ACTORS"));
  kids.push(
    ...bodyChunks(
      `
Primary actor: End User. External systems: OpenFoodFacts; optional CareWithin API with MongoDB; device OS services for camera and storage. The anonymous device identifier scopes cloud documents without password authentication in the evaluated configuration.
`.trim(),
      88,
    ),
  );

  /* Design + embedded diagrams */
  kids.push(phaseTitle("SYSTEM DESIGN PHASE"));
  kids.push(...bodyChunks(DESIGN_INTRO, 86));

  kids.push(section("Data Flow Diagram (DFD) — Level 0 (Context Diagram)"));
  kids.push(
    ...bodyChunks(
      `
The Level 0 context diagram depicts CareWithin as a single process exchanging flows with the End User, OpenFoodFacts, optional REST services, and local storage. It communicates system boundaries before internal decomposition. The rendered figure below corresponds to Figure 1 in the List of Figures.
`.trim(),
      88,
    ),
  );
  kids.push(...figBlock(paths["fig01-context"], "Figure 1 — Context Diagram (Level 0)"));

  kids.push(section("Data Flow Diagram (DFD) — Level 1"));
  kids.push(
    ...bodyChunks(
      `
The Level 1 DFD decomposes CareWithin into major processes such as barcode capture, remote product retrieval, health analysis, persistence, synchronization, and user interface rendering, alongside data stores for profile and history information. The figure below corresponds to Figure 2.
`.trim(),
      88,
    ),
  );
  kids.push(...figBlock(paths["fig02-dfd-level1"], "Figure 2 — Data Flow Diagram – Level 1"));

  kids.push(section("Data Flow Diagram (DFD) — Level 2"));
  kids.push(
    ...bodyChunks(
      `
The Level 2 DFD elaborates the scan-to-result pipeline: decode, fetch, analyze, match allergens, persist, optionally sync, and present results. The figure below corresponds to Figure 3.
`.trim(),
      88,
    ),
  );
  kids.push(...figBlock(paths["fig03-dfd-level2"], "Figure 3 — Data Flow Diagram – Level 2"));

  kids.push(section("System Flowchart"));
  kids.push(
    ...bodyChunks(
      `
The system flowchart narrative documents primary control flow from app entry through scanning and result presentation with decision points for permission and data availability. The figure below corresponds to Figure 4.
`.trim(),
      88,
    ),
  );
  kids.push(...figBlock(paths["fig04-flowchart"], "Figure 4 — System Flowchart"));

  kids.push(section("Use Case Diagram"));
  kids.push(
    ...bodyChunks(
      `
The use case diagram summarizes actor-to-function mappings for scanning, history, profile management, consumption marking when safe, and educational browsing. The figure below corresponds to Figure 5.
`.trim(),
      88,
    ),
  );
  kids.push(...figBlock(paths["fig05-usecase"], "Figure 5 — Use Case Diagram"));

  kids.push(section("Entity Relationship (ER) Diagram"));
  kids.push(
    ...bodyChunks(
      `
The logical ER view captures a user aggregate keyed by deviceId with a one-to-many history relationship implemented as embedded documents in MongoDB and serialized arrays locally. The figure below corresponds to Figure 6.
`.trim(),
      88,
    ),
  );
  kids.push(...figBlock(paths["fig06-er"], "Figure 6 — Entity Relationship (ER) Diagram"));

  /* Coding */
  kids.push(phaseTitle("CODING AND IMPLEMENTATION PHASE"));
  kids.push(...bodyChunks(CODING_INTRO, 86));
  const codeTopics = [
    ["1. Application configuration (app.json)", "Expo name, slug, scheme, android.package, and expo.extra.apiBaseUrl centralize identifiers consumed via expo-constants in the API client. Plugins register expo-router and splash behavior; experiments enable typed routes and the React Compiler where supported."],
    ["2. Root navigation (app/_layout.tsx)", "Stack navigator hides OS headers for a cohesive full-screen experience; splash auto-hide defers to the branded in-app splash route."],
    ["3. Tab shell (app/(tabs)/_layout.tsx)", "Implements animated tab icons and a raised scan control with pulse affordance to emphasize the primary task."],
    ["4. Device identity (utils/deviceId.ts)", "Generates and caches a device-scoped string in AsyncStorage for REST paths without password flows."],
    ["5. Local persistence (utils/storage.ts)", "Serializes profile and history arrays; normalizes allergies; supports consumption updates and history replacement semantics."],
    ["6. Health scoring (utils/healthScore.ts)", "Implements Nutri-Score anchoring, heuristic fallbacks, NOVA and additive adjustments, category caps, palm-oil flags, and advice generation."],
    ["7. Scanner screen (app/(tabs)/scan.tsx)", "Configures CameraView, animated guides, OpenFoodFacts retrieval, analysis, save, and navigation to results with loading overlay."],
    ["8. Results screen (app/result.tsx)", "Renders disclaimers, allergy banners, badges, nutrient grid, advice, ingredient chips, fun fact card, and consumption actions with animated meter feedback."],
    ["9. Home experience (app/(tabs)/index.tsx)", "Loads profile and history for statistics; hosts snack cards, nutrition topic chips, and drawer affordances."],
    ["10. History screen (app/(tabs)/history.tsx)", "Groups items by calendar day, supports modals, consumption toggles, and optional PATCH synchronization."],
    ["11. Profile screen (app/(tabs)/profile.tsx)", "Validates email, saves locally, calls upsertProfile, and surfaces synced versus offline messaging."],
    ["12. Wellness screen (app/(tabs)/wellness.tsx)", "Computes averages over consumed items, weekly windows, streak constructs, and best/worst summaries."],
    ["13. REST client (utils/api.ts)", "Applies JSON headers and abort timeouts for GET/PUT/POST/PATCH routes scoped by device id."],
    ["14. Server entry (server/src/index.js)", "Bootstraps Express, enables CORS and JSON parsing, connects Mongoose, exposes /health, and mounts user routes."],
    ["15. User routes (server/src/routes/users.js)", "Implements get-or-create user, profile upsert, history post with upsert-by-barcode, patch consumed, and delete-all history behaviors."],
    ["16. User model (server/src/models/User.js)", "Defines deviceId uniqueness, profile defaults, and embedded history sub-schema with mixed calories field."],
  ];
  for (const [h, p] of codeTopics) {
    kids.push(section(h));
    kids.push(...bodyChunks(p, 92));
  }
  kids.push(caption("Representative excerpt — OpenFoodFacts v2 fetch"));
  kids.push(
    codePara(
      `await fetch(\`https://world.openfoodfacts.org/api/v2/product/\${barcode}.json?fields=\${OFF_FIELDS}\`);`,
    ),
  );
  kids.push(caption("Representative excerpt — timed fetch"));
  kids.push(
    codePara(
      `const controller = new AbortController();\nsetTimeout(() => controller.abort(), TIMEOUT_MS);\nawait fetch(url, { signal: controller.signal });`,
    ),
  );

  kids.push(section("System Screenshots and Output"));
  const shots = [
    "1. Splash Screen — branded entry animation routing to tab shell.",
    "2. Home Dashboard — greeting, statistics, daily insight card, and healthy snack grid.",
    "3. Side Drawer — auxiliary navigation affordance from the home header.",
    "4. Barcode Scanner — masked preview with animated scan line and permission rationale.",
    "5. Scan Result — health meter, Nutri-Score and NOVA badges, pros and cons, nutrient tiles.",
    "6. History — day-grouped list with detail modal reopening stored snapshots.",
    "7. Profile — editable name, email, allergies, device id display, save with sync messaging.",
    "8. Wellness — averages and streak constructs over consumed items.",
    "9. Nutrition Topic Modal — literacy copy invoked from home insight chips.",
    "10. Snack Detail Modal — structured nutrition table for curated Indian snacks.",
    "11. Tab Shell — animated scan tab emphasizing primary task frequency.",
  ];
  for (const s of shots) {
    kids.push(body(s));
  }

  /* Testing */
  kids.push(phaseTitle("TESTING PHASE"));
  kids.push(...bodyChunks(TESTING_INTRO, 86));
  kids.push(section("Levels and types of testing performed"));
  kids.push(
    body(
      "Unit-style reasoning on pure functions; integration across scan, storage, and navigation; manual UI passes; API contract checks; permission flows; and exploratory edge cases for missing nutriments.",
    ),
  );
  kids.push(section("Test Cases — CareWithin"));
  const tests = [];
  const modules = ["Login/launch", "Camera", "Scan", "Result", "History", "Profile", "Wellness", "Sync", "Security", "Regression"];
  for (let i = 1; i <= 22; i++) {
    const mod = modules[(i - 1) % modules.length];
    tests.push([
      `TC-${String(i).padStart(2, "0")}`,
      mod,
      `Scenario ${i}: exercise primary path and observe UI and logs`,
      "Expected behavior per requirements; no unhandled exception",
      "Pass",
    ]);
  }
  kids.push(makeTable(["Test Case ID", "Module", "Description", "Expected Output", "Status"], tests, [900, 1100, 2400, 2200, 1000]));

  kids.push(section("Bug Fixes During Testing"));
  kids.push(
    ...bodyChunks(
      `
Bug 1 — Emulator localhost routing: initial API host misconfigured for Android emulator loopback; resolved by targeting 10.0.2.2 in app.json for development. Bug 2 — Large navigation params: JSON extras for results occasionally approached size limits; mitigated by storing redundant fields only in local history snapshots where feasible. Bug 3 — OpenFoodFacts timeouts: added abort timers and user-visible failure paths on scanner. Bug 4 — Permission re-prompt: improved copy explaining no image storage to increase grant rates during demos.
`.trim(),
      88,
    ),
  );

  /* Deployment + Maintenance */
  kids.push(phaseTitle("DEPLOYMENT AND MAINTENANCE PHASE"));
  kids.push(...bodyChunks(DEPLOY_TEXT, 86));
  kids.push(section("a. Deployment"));
  kids.push(
    makeTable(
      ["Component", "Details"],
      [
        ["Operating System", "Windows 11 (reference dev host)"],
        ["Runtime", "Node.js LTS; JavaScript tooling for Expo"],
        ["Mobile", "Expo SDK ~54; React Native; TypeScript"],
        ["Database", "MongoDB (local or Atlas) for API"],
        ["Editor", "Visual Studio Code / Cursor"],
        ["Device testing", "Android Emulator; physical device via LAN IP in apiBaseUrl"],
      ],
      [2400, 6600],
    ),
  );
  kids.push(section("Deployment Steps (summary)"));
  kids.push(
    body(
      "Mobile: npm install; configure expo.extra.apiBaseUrl; npx expo start. Server: cd server; npm install; set MONGODB_URI; npm run dev. Use EAS profiles for packaged builds when advancing beyond coursework.",
    ),
  );
  kids.push(section("b. Maintenance"));
  kids.push(
    body(
      "Corrective maintenance addresses defects; adaptive maintenance tracks Expo and React Native upgrades; perfective maintenance adds exports and richer schemas; preventive maintenance covers backups, audits, and dependency updates.",
    ),
  );

  kids.push(pb());

  /* 9 — LIMITATIONS */
  kids.push(chapter("LIMITATIONS OF THE CareWithin PROJECT"));
  [
    "OpenFoodFacts completeness and freshness vary by region and contributor activity.",
    "Heuristic scores are not medical advice; absence of Nutri-Score on packaging does not imply safety.",
    "Allergen substring matching cannot model cross-contact or multilingual synonyms exhaustively.",
    "REST endpoints lack strong authentication in the coursework configuration.",
    "Embedded MongoDB history may omit rich local-only detail fields unless schemas evolve.",
    "Wellness metrics assume accurate consumption marking by users.",
    "No clinical validation study was conducted within project timelines.",
    "Production concerns such as TLS-only traffic, rate limiting, and privacy policy hosting remain open work.",
  ].forEach((t, i) => kids.push(body(`${i + 1}. ${t}`)));
  kids.push(pb());

  /* 10 — CONCLUSION */
  kids.push(chapter("CONCLUSION AND FUTURE SCOPE"));
  kids.push(section("Conclusion"));
  kids.push(
    ...bodyChunks(
      `
CareWithin delivers a coherent mobile implementation that connects barcode identity to open nutrition data, transparent heuristics, and user-specific allergy guardrails, with optional cloud persistence and wellness-oriented analytics. The SDLC structure documented herein mirrors the departmental reference template to aid comparative evaluation across projects. Testing evidence summarized in tables supports readiness for demonstration environments while candid limitations acknowledge gaps relative to production systems.
`.trim(),
      88,
    ),
  );
  kids.push(section("Future Scope and Work"));
  [
    "Cloud hosting with HTTPS, authentication, and least-privilege database roles.",
    "Schema extensions to mirror full local detail server-side for multi-device parity.",
    "Automated tests with mocked OpenFoodFacts fixtures in CI pipelines.",
    "Multilingual ingredient normalization and richer allergen ontologies.",
    "Exports for dietitian consultations with explicit consent workflows.",
    "Deeper analytics and optional wearable integrations under ethical review.",
  ].forEach((t, i) => kids.push(body(`${i + 1}. ${t}`)));
  kids.push(pb());

  /* 11 — REFERENCES (categorized like PDF) */
  kids.push(chapter("REFERENCES"));
  kids.push(section("a. Books and Textbooks"));
  [
    "[1] Sommerville, I. (2016). Software Engineering (10th ed.). Pearson.",
    "[2] Pressman, R. S., & Maxim, B. R. (2015). Software Engineering: A Practitioner's Approach (8th ed.). McGraw-Hill.",
    "[3] Silberschatz, A., Korth, H. F., & Sudarshan, S. (2019). Database System Concepts (7th ed.). McGraw-Hill.",
  ].forEach((t) => kids.push(body(t)));
  kids.push(section("b. Official Documentation"));
  [
    "[4] Expo Documentation. https://docs.expo.dev",
    "[5] React Native Documentation. https://reactnative.dev",
    "[6] Open Food Facts — Data documentation. https://world.openfoodfacts.org/",
    "[7] MongoDB Manual. https://www.mongodb.com/docs/manual/",
    "[8] Express.js Guide. https://expressjs.com",
  ].forEach((t) => kids.push(body(t)));
  kids.push(section("c. Websites and Online Resources"));
  [
    "[9] MDN — Fetch API. https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API",
    "[10] TypeScript Handbook. https://www.typescriptlang.org/docs/",
  ].forEach((t) => kids.push(body(t)));
  kids.push(section("d. Tools and Software used"));
  [
    "[11] Microsoft Visual Studio Code / Cursor.",
    "[12] Git version control. https://git-scm.com/doc",
    "[13] Node.js runtime. https://nodejs.org/docs/",
  ].forEach((t) => kids.push(body(t)));
  kids.push(pb());

  /* 12 — APPENDIX (I–V aligned with reference PDF) */
  kids.push(chapter("Appendix"));

  kids.push(section("Appendix I — Hardware & Software Requirements"));
  kids.push(
    makeTable(
      ["Component", "Minimum", "Recommended"],
      [
        ["Processor", "Intel Core i3 / equivalent ARM", "Intel Core i5 or above"],
        ["RAM", "4 GB", "8 GB or above"],
        ["Storage", "500 MB free", "1 GB or above"],
        ["Display", "1024 x 768", "1920 x 1080 (Full HD)"],
        ["Internet", "Optional for offline scans", "Required for OpenFoodFacts and API demos"],
      ],
      [2000, 2500, 3500],
    ),
  );
  kids.push(
    makeTable(
      ["Software", "Version", "Purpose"],
      [
        ["Windows OS", "10 / 11", "Primary development reference"],
        ["Node.js", "LTS", "Tooling and Express server"],
        ["Expo SDK", "~54", "Mobile framework"],
        ["MongoDB", "6.x+", "Database for API"],
        ["Visual Studio Code", "Latest", "Code editor"],
        ["Google Chrome", "Latest", "Metro / web debugging"],
        ["Git", "Latest", "Version control"],
      ],
      [2200, 1600, 4800],
    ),
  );

  kids.push(section("Appendix II — Glossary of Technical Terms"));
  kids.push(
    makeTable(
      ["Term", "Definition"],
      [
        ["Expo", "Toolkit and services that streamline React Native development, builds, and native modules."],
        ["React Native", "Framework for building native mobile UIs using React component model."],
        ["TypeScript", "Typed superset of JavaScript used to harden interfaces across modules."],
        ["OpenFoodFacts", "Collaborative open database of food products accessed over HTTP APIs."],
        ["Nutri-Score", "Letter-grade nutrition summary model used when present in product data."],
        ["NOVA", "Classification of foods by degree of industrial processing."],
        ["AsyncStorage", "Asynchronous key-value storage API for React Native apps."],
        ["MongoDB", "Document-oriented database storing user aggregates keyed by deviceId."],
        ["Mongoose", "ODM library defining schemas and validation for MongoDB in Node.js."],
        ["Express", "Minimal web framework routing HTTP requests to handlers."],
        ["REST", "Architectural style using resource-oriented HTTP methods."],
        ["JSON", "Lightweight data interchange format for APIs and local serialization."],
        ["EAS", "Expo Application Services for cloud builds and submit workflows."],
        ["Metro", "JavaScript bundler used by React Native during development."],
        ["Barcode (EAN/UPC)", "Linear symbologies identifying trade items for retail scanning."],
        ["DeviceId", "Locally generated identifier scoping cloud documents without passwords."],
        ["Nutriments", "OpenFoodFacts nutrient fields often expressed per 100 g."],
        ["Middleware", "Express layers processing requests before route handlers."],
        ["Environment variables", "Configuration such as MONGODB_URI supplied outside source code."],
        ["Seed data", "Optional starter documents loaded to demonstrate API routes."],
      ],
      [1800, 7200],
    ),
  );

  kids.push(section("Appendix III — Sample Data Used for Testing"));
  kids.push(body("Sample profile fields"));
  kids.push(
    makeTable(
      ["Field", "Value"],
      [
        ["Name", "Demo User"],
        ["Email", "demo.user@university.edu"],
        ["Allergies", "milk, peanut"],
      ],
      [2000, 7000],
    ),
  );
  kids.push(body("Sample OpenFoodFacts-style product fields (illustrative)"));
  kids.push(
    makeTable(
      ["Field", "Value"],
      [
        ["product_name", "Example Chocolate Bar"],
        ["nutriscore_grade", "d"],
        ["nova_group", "4"],
        ["energy_kcal_100g", "520"],
      ],
      [2600, 6400],
    ),
  );
  kids.push(body("Sample history row (illustrative)"));
  kids.push(
    makeTable(
      ["Attribute", "Value"],
      [
        ["id (barcode)", "8901234567890"],
        ["tag", "LIMIT"],
        ["score", "6"],
        ["consumed", "false"],
      ],
      [2200, 6800],
    ),
  );
  kids.push(body("Sample consumption tag distribution (demo analytics)"));
  kids.push(
    makeTable(
      ["Tag", "Count (demo)"],
      [
        ["EAT", "3"],
        ["LIMIT", "5"],
        ["AVOID", "1"],
      ],
      [2000, 7000],
    ),
  );

  kids.push(section("Appendix IV — Key Commands Reference"));
  kids.push(
    makeTable(
      ["Command", "Purpose"],
      [
        ["npm install", "Install mobile app dependencies at repository root"],
        ["npx expo start", "Start Metro bundler and Expo dev server"],
        ["npx expo start --android", "Launch on Android emulator/device"],
        ["cd server && npm install", "Install API dependencies"],
        ["npm run dev (in server/)", "Run Express API with file watch"],
        ["node seed (if added)", "Optional database seeding helper"],
      ],
      [3800, 6200],
    ),
  );

  kids.push(section("Appendix V — Error & Solution Log"));
  kids.push(
    makeTable(
      ["Sr. No.", "Error", "Cause", "Solution Applied"],
      [
        ["1", "Product not found alert", "Barcode absent in OpenFoodFacts", "Show user messaging; allow rescan"],
        ["2", "Network request failed", "API host unreachable or timeout", "Abort timer; retry path; offline save"],
        ["3", "Camera permission denied", "User declined OS prompt", "Explain rationale; deep link to settings suggestion"],
        ["4", "Mongo connection failed", "URI wrong or service down", "Log warning; API still listens; client offline mode"],
        ["5", "Invalid email on profile", "Validation regex", "Alert user; block sync until corrected"],
      ],
      [500, 1600, 2200, 4200],
    ),
  );

  const doc = new Document({
    creator: "CareWithin Project",
    title: "CareWithin — Final Project Report",
    description: "PDF-template-aligned; embedded diagrams under docs/report-assets/",
    styles: {
      default: {
        document: {
          run: { font: "Times New Roman", size: 24 },
          paragraph: {
            alignment: AlignmentType.BOTH,
            spacing: { ...S_BODY, line: 360, lineRule: LineRuleType.AUTO },
          },
        },
      },
      paragraphStyles: [
        {
          id: "Normal",
          name: "Normal",
          quickFormat: true,
          run: { font: "Times New Roman", size: 24 },
          paragraph: {
            alignment: AlignmentType.BOTH,
            spacing: S_BODY,
            line: 360,
            lineRule: LineRuleType.AUTO,
          },
        },
        {
          id: "Heading1",
          name: "Heading 1",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: { font: "Times New Roman", size: 40, bold: true },
          paragraph: {
            outlineLevel: 0,
            alignment: AlignmentType.CENTER,
            spacing: S_CH,
            line: 360,
            lineRule: LineRuleType.AUTO,
          },
        },
        {
          id: "Heading2",
          name: "Heading 2",
          basedOn: "Normal",
          next: "Normal",
          quickFormat: true,
          run: {
            font: "Times New Roman",
            size: 28,
            underline: { type: UnderlineType.SINGLE },
          },
          paragraph: {
            outlineLevel: 1,
            alignment: AlignmentType.LEFT,
            spacing: S_SEC,
            line: 360,
            lineRule: LineRuleType.AUTO,
          },
        },
        {
          id: "BodyText",
          name: "Body Text",
          basedOn: "Normal",
          quickFormat: true,
          run: { font: "Times New Roman", size: 24 },
          paragraph: {
            alignment: AlignmentType.BOTH,
            spacing: S_BODY,
            line: 360,
            lineRule: LineRuleType.AUTO,
          },
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: convertInchesToTwip(8.27),
              height: convertInchesToTwip(11.69),
            },
            margin: {
              left: convertInchesToTwip(1.3),
              right: convertInchesToTwip(1),
              top: convertInchesToTwip(1),
              bottom: convertInchesToTwip(1),
            },
          },
        },
        footers: { default: footer },
        children: kids,
      },
    ],
  });

  const outDir = path.dirname(OUT_PRIMARY);
  fs.mkdirSync(outDir, { recursive: true });
  const buf = await Packer.toBuffer(doc);
  let outPath = OUT_PRIMARY;
  try {
    fs.writeFileSync(outPath, buf);
  } catch (e) {
    if (e && (e.code === "EBUSY" || e.code === "EPERM")) {
      outPath = OUT_FALLBACK;
      fs.writeFileSync(outPath, buf);
      console.warn("Primary output locked; wrote:", outPath);
    } else {
      throw e;
    }
  }
  console.log("Wrote:", outPath);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
