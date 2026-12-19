// ============================================================
// IDEA PLOT — database seed (v2)
// ------------------------------------------------------------
// • 10 engineering courses, each with its OWN collection of
//   relevant technical domains (scalable CourseDomain mapping).
// • 12 curated starter projects, each carrying the full set of
//   project information (problem, solution, objectives,
//   features, stack, languages, frameworks, tools, approach,
//   outcome, applications, skills, enhancements, roadmap…).
// • Three meaningful difficulty levels: Easy / Medium / Hard.
// • Idempotent: re-running upgrades existing rows in place,
//   normalises legacy difficulty values and cleans orphan rows.
//
// Run with:  npm run db:seed
// ============================================================
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

// ------------------------------------------------------------
// Courses
// ------------------------------------------------------------
const COURSES = [
  { name: "B.Tech Computer Science & Engineering", icon: "💻", description: "Software systems, algorithms and computing" },
  { name: "B.Tech Information Technology", icon: "🖥️", description: "IT systems, networks and enterprise software" },
  { name: "B.Tech Artificial Intelligence & Data Science", icon: "🤖", description: "Intelligent systems and data-driven engineering" },
  { name: "B.Tech Electronics & Communication", icon: "📡", description: "Signals, communication systems and electronics" },
  { name: "B.Tech Electrical & Electronics", icon: "⚡", description: "Power systems, machines and control" },
  { name: "B.Tech Mechanical Engineering", icon: "⚙️", description: "Design, manufacturing and thermal systems" },
  { name: "B.Tech Civil Engineering", icon: "🏗️", description: "Structures, transport and construction tech" },
  { name: "B.Tech Chemical Engineering", icon: "🧪", description: "Process engineering and materials" },
  { name: "B.Tech Biotechnology", icon: "🧬", description: "Biology-based engineering and processes" },
  { name: "MCA / M.Tech (any branch)", icon: "🎓", description: "Post-graduate computing and engineering" },
];

// ------------------------------------------------------------
// Course → domain collections (each course gets its own list;
// shared names reuse one Domain row via the join table)
// ------------------------------------------------------------
const COURSE_DOMAINS = {
  "B.Tech Computer Science & Engineering": [
    "Artificial Intelligence", "Machine Learning", "Deep Learning", "Data Science",
    "Data Analytics", "Cybersecurity", "Network Security", "Blockchain Technology",
    "Cloud Computing", "Internet of Things", "Web Development",
    "Mobile Application Development", "Computer Vision",
    "Natural Language Processing", "Big Data Technologies", "Distributed Systems",
    "Database Management Systems", "Software Engineering", "DevOps",
    "Edge Computing", "Human-Computer Interaction", "Quantum Computing",
    "Information Retrieval", "Generative AI", "Reinforcement Learning",
    "Game Development", "Augmented & Virtual Reality", "Robotics",
    "Financial Technology", "MLOps",
  ],
  "B.Tech Information Technology": [
    "Web Development", "Mobile Application Development", "Cloud Computing",
    "Cybersecurity", "Network Security", "Data Science", "Data Analytics",
    "DevOps", "Database Management Systems", "Software Engineering",
    "Internet of Things", "Blockchain Technology", "Big Data Technologies",
    "Human-Computer Interaction", "Augmented & Virtual Reality",
    "Information Retrieval", "Generative AI",
  ],
  "B.Tech Artificial Intelligence & Data Science": [
    "Machine Learning", "Deep Learning", "Natural Language Processing",
    "Computer Vision", "Data Mining", "Predictive Analytics",
    "Big Data Analytics", "Business Intelligence", "Generative AI",
    "Reinforcement Learning", "Recommendation Systems",
    "Time-Series Forecasting", "Explainable AI", "Statistical Learning",
    "Intelligent Automation", "Data Science", "Data Analytics",
    "Edge Computing", "MLOps", "Anomaly Detection", "Health Tech",
    "Artificial Intelligence",
  ],
  "B.Tech Electronics & Communication": [
    "Embedded Systems", "VLSI Design", "Internet of Things", "Robotics",
    "Wireless Communication", "Digital Signal Processing", "Antenna Design",
    "Communication Networks", "FPGA Design", "Microcontrollers",
    "Semiconductor Technology", "Computer Vision", "Edge AI",
    "Sensor Networks", "Biomedical Electronics", "5G Communications",
    "Autonomous Systems", "Electronic Design Automation",
  ],
  "B.Tech Electrical & Electronics": [
    "Renewable Energy", "Smart Grids", "Electric Vehicles", "Power Electronics",
    "Electrical Machines", "Energy Management", "Industrial Automation",
    "Control Systems", "Battery Management Systems", "Smart Metering",
    "Power System Protection", "Solar Energy Systems",
    "Embedded Control Systems", "Internet of Things", "Robotics",
    "Energy Storage Systems", "Microgrids",
  ],
  "B.Tech Mechanical Engineering": [
    "Robotics", "CAD/CAM", "Computational Fluid Dynamics", "Thermal Engineering",
    "Manufacturing Automation", "Industrial IoT", "Renewable Energy Systems",
    "Automotive Engineering", "Mechatronics", "Material Science",
    "3D Printing", "Predictive Maintenance", "Finite Element Analysis",
    "Drone Technology", "Augmented & Virtual Reality",
  ],
  "B.Tech Civil Engineering": [
    "Structural Engineering", "Sustainable Construction",
    "Transportation Engineering", "Geotechnical Engineering",
    "Environmental Engineering", "Smart Cities",
    "Building Information Modelling", "Construction Management",
    "Disaster Management", "Water Resource Management",
    "Green Building Technology", "Earthquake Engineering",
    "Remote Sensing & GIS",
  ],
  "B.Tech Chemical Engineering": [
    "Process Engineering", "Chemical Process Simulation", "Water Treatment",
    "Renewable Energy", "Industrial IoT", "Data Analytics",
    "Safety Engineering", "Polymer Technology", "Predictive Maintenance",
  ],
  "B.Tech Biotechnology": [
    "Bioinformatics", "Genomic Data Analysis", "Bioprocess Engineering",
    "Medical Image Analysis", "Health Tech", "Agricultural Biotechnology",
    "Biomedical Electronics", "Data Science", "Artificial Intelligence",
  ],
  "MCA / M.Tech (any branch)": [
    "Artificial Intelligence", "Machine Learning", "Web Development",
    "Mobile Application Development", "Cybersecurity", "Cloud Computing",
    "Data Science", "DevOps", "Software Engineering",
    "Database Management Systems", "Generative AI", "Internet of Things",
    "Blockchain Technology", "Augmented & Virtual Reality",
    "Big Data Technologies", "Human-Computer Interaction",
  ],
};

// ------------------------------------------------------------
// Domain icon/colour resolver (keyword based — new domains get
// sensible styles automatically as collections grow)
// ------------------------------------------------------------
const DOMAIN_STYLES = [
  [/artificial|intelligen|generative ai|autonomous/i, "🧠", "#8B5CF6"],
  [/machine learning|deep learning|reinforcement|mlops/i, "🤖", "#7C5CFF"],
  [/data|mining|analytic|predictive|statistical|time-series|anomaly|business intel/i, "📊", "#06B6D4"],
  [/cyber|security|network secur/i, "🔐", "#EF4444"],
  [/blockchain|web3/i, "🔗", "#F97316"],
  [/cloud|devops|distributed|edge comput/i, "☁️", "#3B82F6"],
  [/internet of things|iot|sensor/i, "📶", "#F59E0B"],
  [/web develop|frontend|human-computer|full.?stack/i, "🌐", "#3B82F6"],
  [/mobile|app develop/i, "📱", "#10B981"],
  [/computer vision|image/i, "👁️", "#6366F1"],
  [/language|nlp|information retrieval|conversation/i, "💬", "#A855F7"],
  [/big data|distributed system|database|quantum/i, "🗄️", "#0EA5E9"],
  [/software|code|programming/i, "🧩", "#64748B"],
  [/robot|drone|mechatronic|autonomous system/i, "🤖", "#EC4899"],
  [/embedded|microcontroller|fpga|vlsi|semiconductor|electronic|antenna|wireless|communication|signal|5g|radar/i, "📡", "#F43F5E"],
  [/energy|solar|grid|power|electric vehicle|battery|microgrid|smart meter/i, "⚡", "#84CC16"],
  [/health|biomedical|genomic|bioinformat|biotech|medical/i, "🩺", "#14B8A6"],
  [/game/i, "🎮", "#A855F7"],
  [/augmented|virtual reality|metaverse/i, "🥽", "#6366F1"],
  [/financial|fintech/i, "💳", "#22C55E"],
  [/sustain|green|environment|water|climate|construction|structural|civil|city|transport|geotechnical|earthquake/i, "🌱", "#84CC16"],
  [/thermal|fluid|material|manufactur|automotive|3d printing|cad|finite|heat/i, "⚙️", "#94A3B8"],
  [/process|chemical|polymer|safety/i, "🧪", "#F59E0B"],
  [/agricultur/i, "🌾", "#65A30D"],
  [/recommend|automation|intelligent/i, "✨", "#7C5CFF"],
];

function styleFor(name) {
  for (const [re, icon, color] of DOMAIN_STYLES) {
    if (re.test(name)) return { icon, color };
  }
  return { icon: "💡", color: "#7C5CFF" };
}

// ------------------------------------------------------------
// Technologies catalog
// ------------------------------------------------------------
const TECHNOLOGIES = [
  ["Python", "Language"], ["JavaScript", "Language"], ["TypeScript", "Language"],
  ["Dart", "Language"], ["Java", "Language"], ["C++", "Language"],
  ["Solidity", "Language"], ["R", "Language"], ["SQL", "Language"],
  ["React", "Frontend"], ["Next.js", "Frontend"], ["Node.js", "Backend"],
  ["Express", "Backend"], ["FastAPI", "Backend"], ["Django", "Backend"],
  ["Flutter", "Mobile"], ["React Native", "Mobile"], ["PostgreSQL", "Database"],
  ["MongoDB", "Database"], ["Redis", "Database"], ["Firebase", "Backend"],
  ["TensorFlow", "AI/ML"], ["PyTorch", "AI/ML"], ["scikit-learn", "AI/ML"],
  ["OpenCV", "AI/ML"], ["LangChain", "AI/ML"], ["Docker", "DevOps"],
  ["AWS", "Cloud"], ["Azure", "Cloud"], ["Git", "Tooling"],
  ["Arduino", "Hardware"], ["Raspberry Pi", "Hardware"], ["ESP32", "Hardware"],
  ["MQTT", "IoT"], ["Ethereum", "Blockchain"], ["Three.js", "3D"],
  ["Unity", "Game"], ["Tailwind CSS", "Frontend"], ["Chart.js", "Frontend"],
  ["Pandas", "Data"], ["D3.js", "Frontend"], ["Socket.IO", "Backend"],
  ["GraphQL", "Backend"], ["Kubernetes", "DevOps"], ["FPGA (Verilog)", "Hardware"],
  ["MediaPipe", "AI/ML"], ["Hardhat", "Blockchain"], ["Tableau", "Data"],
];

// ------------------------------------------------------------
// Curated starter projects — full information set
// ------------------------------------------------------------
const PROJECTS = [
  {
    title: "AI-Powered Campus Waste Segregation Robot",
    tagline: "Computer-vision bin that sorts waste and reports fill levels live",
    domain: "Robotics", course: "B.Tech Mechanical Engineering",
    difficulty: "Medium", category: "Robotics / IoT", estimatedHours: 480,
    languages: ["Python"],
    description:
      "A camera-equipped waste bin that classifies dry, wet and hazardous waste using a lightweight image model, actuates the correct flap, and streams fill-level analytics to a campus dashboard.",
    tech: ["Python", "OpenCV", "TensorFlow", "Raspberry Pi", "MQTT"],
    frameworks: ["TensorFlow Lite", "Flask"], tools: ["Raspberry Pi OS", "Arduino IDE", "Git", "Postman"],
    detail: {
      problemStatement: "Campus waste bins are mixed and overflowing because segregation depends on manual effort with no feedback loop.",
      proposedSolution: "An edge-AI bin: camera + on-device classifier routes waste via servo flaps, while ultrasonic sensors publish fill levels over MQTT to a live dashboard.",
      fullDescription: "Students build a compact bin with a Raspberry Pi and camera that runs an on-device image classifier for waste categories. Predictions drive a servo-controlled flap, while an ultrasonic sensor reports fill level over MQTT to a web dashboard that shows bin status across campus. The team compares quantized models for edge performance and logs classification accuracy for the final report.",
      objectives: [
        "Collect and label a waste-image dataset for 3+ categories",
        "Train and quantise a CNN that runs in real time on edge hardware",
        "Integrate sensors, actuators and MQTT telemetry",
        "Deliver a live campus fill-level dashboard",
      ],
      keyFeatures: ["On-device waste classification", "Automatic flap routing", "Fill-level telemetry", "Campus dashboard with live bin map", "Accuracy and latency report"],
      implementationApproach: "Phase 1 dataset and model in Python; phase 2 hardware rig and power budget; phase 3 MQTT ingestion service; phase 4 React dashboard; phase 5 two-week pilot with measurements.",
      expectedOutcome: "A working prototype that sorts ≥85% of test images correctly and a dashboard reporting real-time bin status, plus a benchmarked model-size vs accuracy report.",
      applications: ["Smart campuses", "Municipal smart bins", "E-waste handling", "Hostel mess areas"],
      futureEnhancements: ["Multi-camera bins", "Reward points for correct disposal", "Route-optimised collection trucks"],
      skills: ["Python", "CNNs", "Embedded Linux", "MQTT", "Hardware integration"],
      milestones: [
        { week: "Weeks 1-3", title: "Dataset & model", details: "Collect/curate waste images, train and quantise a CNN, reach target accuracy." },
        { week: "Weeks 4-6", title: "Hardware rig", details: "Mount camera, servo flap and ultrasonic sensor; validate power budget." },
        { week: "Weeks 7-10", title: "Edge integration", details: "Run inference on the Pi, publish telemetry over MQTT." },
        { week: "Weeks 11-14", title: "Dashboard & pilot", details: "Build dashboard, run a two-week pilot, write the report." },
      ],
      careerRelevance: "Shows embedded ML, hardware integration and IoT telemetry — strong for robotics and edge-AI roles.",
      tips: "Start with 3 waste classes only; accuracy on a tiny honest dataset beats a bloated one.",
    },
  },
  {
    title: "Fake News & Deepfake Detection Chrome Extension",
    tagline: "Browser-side credibility scoring for news and manipulated media",
    domain: "Cybersecurity", course: "B.Tech Computer Science & Engineering",
    difficulty: "Medium", category: "Security", estimatedHours: 400,
    languages: ["JavaScript", "Python"],
    description:
      "A browser extension that scores article credibility from source reputation, linguistic signals and image provenance, then warns users about likely misinformation and manipulated media.",
    tech: ["JavaScript", "Python", "FastAPI", "scikit-learn", "PostgreSQL"],
    frameworks: ["FastAPI", "scikit-learn"], tools: ["Chrome DevTools", "Postman", "Git", "Jupyter"],
    detail: {
      problemStatement: "Students and the public share misinformation because credibility signals are invisible at the moment of reading.",
      proposedSolution: "A Manifest v3 extension that extracts article text and metadata, calls a FastAPI scoring service combining a text classifier, source reputation and image provenance, and renders a traffic-light badge with explanations.",
      fullDescription: "The extension extracts article text and metadata in the browser and calls a FastAPI service that combines a trained text classifier, source-reputation lookups and reverse-image provenance checks. Results render as a traffic-light badge with an explanation panel. The team measures precision/recall on a public fake-news corpus and studies adversarial cases such as satirical sites.",
      objectives: [
        "Build a labelled corpus and baseline credibility classifier",
        "Implement reputation + provenance signals in a backend API",
        "Ship a Manifest v3 extension with explainable badges",
        "Evaluate precision/recall and run a small user study",
      ],
      keyFeatures: ["One-click credibility badge", "Explanation panel with signals", "Source reputation database", "Image provenance check", "Classifier evaluation report"],
      implementationApproach: "Train classifiers offline in Jupyter, expose them through FastAPI with caching, build the extension UI, then iterate on adversarial examples from the evaluation set.",
      expectedOutcome: "An installable extension scoring news pages in under 300 ms, with a written evaluation showing measurable accuracy against a held-out test set.",
      applications: ["News portals", "Social-media fact checking", "Media literacy workshops"],
      futureEnhancements: ["On-device model", "Community ratings", "Multilingual support"],
      skills: ["JavaScript", "NLP classification", "Browser security", "API design", "Evaluation methodology"],
      milestones: [
        { week: "Weeks 1-3", title: "Corpus & baseline", details: "Assemble dataset, train baseline text classifier, define scoring rubric." },
        { week: "Weeks 4-7", title: "Backend API", details: "FastAPI service with caching, rate limits and reputation store." },
        { week: "Weeks 8-11", title: "Extension UI", details: "Manifest v3 extension, badge UI, options page, permissions review." },
        { week: "Weeks 12-15", title: "Evaluation", details: "User study, adversarial testing, write-up." },
      ],
      careerRelevance: "Demonstrates ML ops, browser security and threat modelling — valued in security and product engineering.",
      tips: "Be explicit about limitations: the tool scores signals, it does not 'prove' truth.",
    },
  },
  {
    title: "Crop Doctor: On-Device Plant Disease Detection",
    tagline: "Offline-first mobile app that diagnoses crop leaf diseases",
    domain: "Computer Vision", course: "B.Tech Artificial Intelligence & Data Science",
    difficulty: "Easy", category: "AI / ML", estimatedHours: 320,
    languages: ["Python", "Dart"],
    description:
      "A Flutter app that runs a compact CNN on-device to identify leaf diseases from photos, works fully offline for field use, and suggests treatment steps in the local language.",
    tech: ["Flutter", "Python", "TensorFlow", "Firebase"],
    frameworks: ["Flutter", "TensorFlow Lite"], tools: ["Android Studio", "Firebase Console", "Git"],
    detail: {
      problemStatement: "Smallholder farmers lack timely, affordable diagnosis of leaf diseases, leading to avoidable yield loss.",
      proposedSolution: "Fine-tune a lightweight CNN on a public plant-disease dataset, convert it for on-device inference, and wrap it in an offline-first Flutter app with treatment guidance.",
      fullDescription: "Students fine-tune a MobileNet-class model on a public plant-disease dataset, convert it for on-device inference, and wrap it in a Flutter app with an offline cache. The app returns disease name, confidence, severity guidance and treatment suggestions, with a history screen and optional photo upload for community learning.",
      objectives: [
        "Fine-tune a compact image classifier on plant-disease data",
        "Export the model for mobile (TFLite) with quantisation",
        "Build an offline-first Flutter UI with scan history",
        "Validate accuracy and latency on mid-range phones",
      ],
      keyFeatures: ["Offline on-device inference", "Disease + confidence output", "Treatment suggestions", "Scan history", "Low-bandwidth sync"],
      implementationApproach: "Train in Python → export TFLite → integrate via Flutter platform channels → local storage first, optional Firebase sync → field testing with real leaf photos.",
      expectedOutcome: "An APK that diagnoses common leaf diseases in under 1 second per photo with ≥80% top-1 accuracy on a held-out set.",
      applications: ["Farmer extension services", "Agricultural colleges", "Insurance crop assessment"],
      futureEnhancements: ["Pest detection", "Voice guidance for low-literacy users", "Fertiliser recommendations"],
      skills: ["Python", "Transfer learning", "Flutter", "Mobile deployment"],
      milestones: [
        { week: "Weeks 1-3", title: "Model fine-tuning", details: "Train on plant-disease dataset, export lightweight model." },
        { week: "Weeks 4-7", title: "Flutter app shell", details: "Camera flow, inference bridge, results UI." },
        { week: "Weeks 8-10", title: "Content & offline", details: "Treatment content, local storage, background sync." },
        { week: "Weeks 11-13", title: "Field test", details: "Test with real leaf photos, measure latency and accuracy." },
      ],
      careerRelevance: "Classic applied-AI mobile project — great for ML engineer and mobile developer portfolios.",
      tips: "Cap model size under 15 MB and benchmark on a low-end phone, not just an emulator.",
    },
  },
  {
    title: "Peer-to-Peer Campus Marketplace with Escrow",
    tagline: "Student buy/sell platform with wallet, escrow and dispute flow",
    domain: "Blockchain Technology", course: "B.Tech Computer Science & Engineering",
    difficulty: "Hard", category: "Blockchain", estimatedHours: 560,
    languages: ["TypeScript", "Solidity"],
    description:
      "A full-stack marketplace where students list items, pay through an in-app wallet, and funds are held in a smart-contract escrow released only after confirmation — with an on-chain dispute trail.",
    tech: ["Next.js", "Solidity", "Ethereum", "PostgreSQL", "Node.js"],
    frameworks: ["Next.js", "Express", "Hardhat"], tools: ["Hardhat", "MetaMask", "Git", "Postman"],
    detail: {
      problemStatement: "Cash-on-delivery campus trades lack trust: buyers fear no-shows, sellers fear non-payment.",
      proposedSolution: "A Next.js marketplace with an Express API and a Solidity escrow contract on a testnet; funds release on confirmation and disputes route to an arbiter contract.",
      fullDescription: "The team builds a Next.js marketplace with an Express API and a Solidity escrow contract deployed to a testnet. Buyers fund escrow, sellers ship/hand over, and either party can open a dispute that routes to a designated arbiter contract. Off-chain, PostgreSQL stores listings, orders and chat, while events from the contract reconcile state.",
      objectives: [
        "Design and unit-test an escrow state machine in Solidity",
        "Build listings, orders and chat with an Express API",
        "Integrate wallet login and event-driven order sync",
        "Run a testnet beta with real dispute scenarios",
      ],
      keyFeatures: ["Listings & search", "Escrow-funded checkout", "Dispute + arbitration flow", "Event-driven order sync", "Testnet wallet login"],
      implementationApproach: "Contract-first with Hardhat tests → API and DB → frontend wallet flows → event listeners reconcile chain state → security review and gas profiling.",
      expectedOutcome: "A testnet-deployed marketplace handling the full buy → escrow → release/dispute cycle with documented contract assumptions.",
      applications: ["Student marketplaces", "B2B peer trading", "Gig-payment escrow"],
      futureEnhancements: ["NFT receipts", "Reputation tokens", "Cross-chain support"],
      skills: ["Solidity", "Smart-contract security", "Full-stack TypeScript", "Event-driven design"],
      milestones: [
        { week: "Weeks 1-4", title: "Contract design", details: "Escrow state machine, unit tests, testnet deployment." },
        { week: "Weeks 5-8", title: "Marketplace core", details: "Listings, orders, API, wallet connect." },
        { week: "Weeks 9-12", title: "Disputes & sync", details: "Arbitration path, event listeners, reconciliation." },
        { week: "Weeks 13-16", title: "Audit & launch", details: "Gas profiling, threat model, testnet beta with real users." },
      ],
      careerRelevance: "Proves smart-contract + full-stack ability — differentiating for Web3 and backend roles.",
      tips: "Never handle real funds; testnet only, and document every contract assumption.",
    },
  },
  {
    title: "Real-Time Sign Language to Speech Translator",
    tagline: "Webcam-based sign recognition with live speech output",
    domain: "Artificial Intelligence", course: "B.Tech Artificial Intelligence & Data Science",
    difficulty: "Hard", category: "AI / ML", estimatedHours: 540,
    languages: ["Python", "JavaScript"],
    description:
      "A web app that recognizes a compact sign-language vocabulary from webcam frames using a pose-estimation model and converts recognized phrases to speech and captions in real time.",
    tech: ["Python", "JavaScript", "TensorFlow", "React", "OpenCV"],
    frameworks: ["React", "TensorFlow.js", "MediaPipe"], tools: ["OpenCV", "Jupyter", "Git"],
    detail: {
      problemStatement: "Deaf and hard-of-hearing users are often excluded from spoken-only interactions in public services.",
      proposedSolution: "Stream webcam frames through a pose/hand-landmark extractor, classify landmark sequences with a temporal model, and render captions plus speech output in the browser.",
      fullDescription: "The project uses MediaPipe pose/hand landmarks as model input, trains a temporal classifier over landmark sequences, and streams predictions to a React front end that displays captions and speaks via the browser. The team defines a 30-sign vocabulary, measures per-sign F1 and end-to-end latency, and studies failure modes like occlusion.",
      objectives: [
        "Record a multi-signer landmark dataset for 30 signs",
        "Train a sequence classifier with strong per-class F1",
        "Build a real-time webcam pipeline with confidence gating",
        "Evaluate latency and usability with volunteer testers",
      ],
      keyFeatures: ["Real-time landmark tracking", "30-sign vocabulary", "Speech + caption output", "Confidence thresholding UI", "Latency/F1 evaluation"],
      implementationApproach: "Landmark capture → sequence dataset → LSTM/temporal-conv training → browser inference via TensorFlow.js → UI with confidence thresholds → user study.",
      expectedOutcome: "A browser demo recognising 30 signs at ≥85% F1 with end-to-end latency under 400 ms, documented with failure analysis.",
      applications: ["Hospital reception counters", "Classroom accessibility", "Public service desks"],
      futureEnhancements: ["Continuous sentence parsing", "Finger-spelling support", "Mobile app version"],
      skills: ["Sequence modelling", "Computer vision", "Real-time web", "Accessibility design"],
      milestones: [
        { week: "Weeks 1-4", title: "Data collection", details: "Record landmark dataset across users and lighting conditions." },
        { week: "Weeks 5-8", title: "Model", details: "Train sequence classifier, tune thresholds." },
        { week: "Weeks 9-12", title: "Web app", details: "Webcam pipeline, results UI, speech output." },
        { week: "Weeks 13-16", title: "Evaluation", details: "Per-user testing, latency budget, accessibility review." },
      ],
      careerRelevance: "Showcases sequence modelling, real-time ML and accessibility — a memorable interview story.",
      tips: "Collect data from multiple signers early; single-signer datasets collapse in evaluation.",
    },
  },
  {
    title: "Smart Energy Monitor for Hostel Rooms",
    tagline: "IoT clamp meters with a live dashboard and anomaly alerts",
    domain: "Renewable Energy", course: "B.Tech Electrical & Electronics",
    difficulty: "Easy", category: "IoT", estimatedHours: 300,
    languages: ["Python", "JavaScript"],
    description:
      "Clamp-sensor nodes measure hostel room power usage every few seconds, publish it over MQTT, and show live consumption, cost estimates and appliance-level anomaly alerts on a dashboard.",
    tech: ["ESP32", "Arduino", "MQTT", "React", "PostgreSQL"],
    frameworks: ["React", "Express"], tools: ["Arduino IDE", "Mosquitto", "Git"],
    detail: {
      problemStatement: "Hostels have no visibility into electricity waste, so conservation campaigns have no data behind them.",
      proposedSolution: "CT-clamp sensors on ESP32 nodes publish real power over MQTT; an ingest service stores readings and a dashboard shows live usage, cost and spike alerts.",
      fullDescription: "Students build current-sensing nodes (CT clamp + ESP32) that sample real power, publish to an MQTT broker, and land in PostgreSQL via a small ingest service. A React dashboard shows live wattage, daily cost, per-room rankings and spike alerts, plus weekly reports the hostel office can act on.",
      objectives: [
        "Calibrate CT-clamp sensors against a reference meter",
        "Firmware that samples and publishes real power reliably",
        "Ingest pipeline into PostgreSQL with downsampling",
        "Dashboard with live charts, cost model and alerts",
      ],
      keyFeatures: ["Per-room power telemetry", "Live dashboard", "Cost estimation", "Spike/anomaly alerts", "Weekly savings report"],
      implementationApproach: "Calibrate hardware first, then firmware + MQTT, then ingest service, then dashboard, then a month-long deployment for the report.",
      expectedOutcome: "6+ rooms instrumented for a month with a verified ±5% accuracy claim and a weekly energy report.",
      applications: ["Hostels & dormitories", "Lab power auditing", "Home energy monitoring"],
      futureEnhancements: ["Solar output tracking", "Automated load shedding", "Mobile push alerts"],
      skills: ["C/C++ embedded", "MQTT", "Data visualization", "Sensor calibration"],
      milestones: [
        { week: "Weeks 1-3", title: "Sensor calibration", details: "CT clamp calibration against a reference meter." },
        { week: "Weeks 4-6", title: "Firmware & MQTT", details: "Sampling, publishing, reconnect logic, OTA basics." },
        { week: "Weeks 7-10", title: "Ingest & dashboard", details: "Broker → Postgres pipeline, live charts, alerts." },
        { week: "Weeks 11-13", title: "Deployment", details: "Install in 6+ rooms, collect a month of data, report." },
      ],
      careerRelevance: "End-to-end IoT with real hardware deployment — strong for embedded and energy-tech roles.",
      tips: "Safety first: keep mains wiring professional and use properly rated clamps.",
    },
  },
  {
    title: "Automated Code Review Assistant for Student Repos",
    tagline: "CI bot that reviews pull requests with style, test and security checks",
    domain: "DevOps", course: "B.Tech Computer Science & Engineering",
    difficulty: "Medium", category: "DevTools", estimatedHours: 420,
    languages: ["JavaScript", "Python"],
    description:
      "A GitHub App that comments on pull requests with automated style, complexity, test-coverage and dependency-vulnerability feedback, tuned for teaching-repository workflows.",
    tech: ["Node.js", "JavaScript", "Docker", "PostgreSQL", "Express"],
    frameworks: ["Express", "Octokit"], tools: ["Docker", "GitHub Actions", "Git", "Postman"],
    detail: {
      problemStatement: "Students submit PRs that maintainers review manually, delaying feedback that a bot could give instantly.",
      proposedSolution: "A webhook-driven GitHub App that runs linting, coverage gates and advisory scans in sandboxed containers and posts structured review comments, with findings stored for analytics.",
      fullDescription: "The team builds a GitHub App using webhooks: on PR events it checks out the branch in a sandboxed container, runs linters, a coverage gate and an advisory scanner, then posts a structured review comment. Findings are stored in PostgreSQL for analytics such as most common issues per course. Security controls include signed webhooks and no arbitrary code execution outside containers.",
      objectives: [
        "Register a GitHub App with signed webhook verification",
        "Containerise the analysis pipeline with hard timeouts",
        "Post structured, low-noise PR review comments",
        "Store findings and surface per-course analytics",
      ],
      keyFeatures: ["Webhook-driven reviews", "Coverage gate", "Dependency advisory scan", "Review analytics", "Signed webhook verification"],
      implementationApproach: "Webhook receiver → job queue → sandboxed container run → comment renderer → Postgres analytics; iterate noise thresholds with a real class repo.",
      expectedOutcome: "A bot reviewing PRs in under 90 seconds with a measured false-positive rate below 10% on a pilot repository.",
      applications: ["Teaching labs", "Open-source onboarding", "Internal code review"],
      futureEnhancements: ["AI summarised diffs", "Rubric-based grading", "Slack notifications"],
      skills: ["Node.js", "Docker", "CI/CD", "GitHub API", "Security hygiene"],
      milestones: [
        { week: "Weeks 1-3", title: "GitHub App skeleton", details: "App registration, webhooks, signature verification." },
        { week: "Weeks 4-7", title: "Analysis pipeline", details: "Containerised lint/coverage/security runs." },
        { week: "Weeks 8-11", title: "Reporting & storage", details: "PR comments, findings schema, analytics queries." },
        { week: "Weeks 12-15", title: "Pilot", details: "Run on a real course repo, tune rules, measure noise." },
      ],
      careerRelevance: "CI/CD, containers and GitHub integrations are directly hireable DevOps/backend skills.",
      tips: "Measure false-positive rate — noisy bots get disabled by users immediately.",
    },
  },
  {
    title: "Accessible Navigation Assistant for Visually Impaired Users",
    tagline: "Obstacle-aware indoor navigation with audio guidance",
    domain: "Mobile Application Development", course: "B.Tech Information Technology",
    difficulty: "Hard", category: "Mobile", estimatedHours: 460,
    languages: ["Dart", "Python"],
    description:
      "A mobile app combining indoor beacons and on-device obstacle detection to guide visually impaired users through buildings with spatial audio directions and haptic cues.",
    tech: ["Flutter", "Python", "OpenCV", "Firebase"],
    frameworks: ["Flutter", "Firebase"], tools: ["Android Studio", "BLE Scanner", "Git"],
    detail: {
      problemStatement: "Indoor spaces like campuses and hospitals remain difficult to navigate independently for visually impaired visitors.",
      proposedSolution: "Fuse BLE beacon trilateration with camera-based obstacle detection to estimate position and hazards, then give turn-by-turn spatial audio instructions with haptic patterns.",
      fullDescription: "The app fuses BLE beacon trilateration with camera-based obstacle detection to estimate position and hazards, then gives turn-by-turn audio instructions using spatialized sound and vibration patterns. The team evaluates positioning error indoors, latency of obstacle warnings, and usability with volunteer testers following accessibility guidelines.",
      objectives: [
        "Survey a building and deploy BLE beacon anchors",
        "Achieve room-level positioning from trilateration",
        "On-device obstacle warnings with conservative recall",
        "Guided usability trials with visually impaired testers",
      ],
      keyFeatures: ["BLE indoor positioning", "Obstacle warnings", "Spatial audio directions", "Haptic cue patterns", "Accessibility-first UI"],
      implementationApproach: "Beacon survey → positioning engine → obstacle detection module → route planner → audio/haptic UX → iterative user trials.",
      expectedOutcome: "An app navigating testers between campus buildings with ≤3 m positioning error and no missed obstacles in a scripted trial.",
      applications: ["Hospitals", "Airports", "University campuses", "Museums"],
      futureEnhancements: ["Crowdsourced hazard map", "Watch-face companion", "Elevator/stair detection"],
      skills: ["Flutter", "BLE", "Computer vision", "Accessibility standards", "User research"],
      milestones: [
        { week: "Weeks 1-4", title: "Positioning", details: "Beacon survey, trilateration, error measurement." },
        { week: "Weeks 5-8", title: "Obstacle detection", details: "On-device detection with conservative recall settings." },
        { week: "Weeks 9-12", title: "Guidance UX", details: "Audio/haptic design, route engine, voice prompts." },
        { week: "Weeks 13-16", title: "User study", details: "Guided trials with testers, iterate, document." },
      ],
      careerRelevance: "Mobile + sensing + accessibility is rare in student portfolios and socially impactful.",
      tips: "Prioritise false-negative avoidance: a missed obstacle is far worse than a false alarm.",
    },
  },
  {
    title: "Federated Learning Demo for Privacy-Preserving Health Predictions",
    tagline: "Train a risk model across hospital silos without sharing raw data",
    domain: "Health Tech", course: "B.Tech Artificial Intelligence & Data Science",
    difficulty: "Hard", category: "AI / ML", estimatedHours: 520,
    languages: ["Python"],
    description:
      "A simulation platform that trains a shared risk-prediction model across multiple hospital data silos using federated averaging, with privacy metrics and a comparison to centralised training.",
    tech: ["Python", "PyTorch", "FastAPI", "PostgreSQL", "Docker"],
    frameworks: ["PyTorch", "FastAPI"], tools: ["Docker", "Jupyter", "MLflow", "Git"],
    detail: {
      problemStatement: "Hospitals cannot pool patient data for model training due to privacy regulations, limiting predictive healthcare research.",
      proposedSolution: "Simulate several hospitals with non-IID data partitions and run FedAvg so only model updates move between silos; compare against a centralised baseline with privacy noise experiments.",
      fullDescription: "Students simulate several hospitals, each holding a local partition of a clinical dataset, and implement FedAvg so only model gradients move between silos. The platform reports accuracy versus a centralised baseline, gradient-noise privacy experiments, and communication cost. A FastAPI dashboard visualises rounds, per-silo metrics and privacy/accuracy trade-offs.",
      objectives: [
        "Partition a public clinical dataset non-IID across silos",
        "Implement a federated training loop with checkpointing",
        "Benchmark against centralised training",
        "Quantify privacy/accuracy and communication trade-offs",
      ],
      keyFeatures: ["Multi-silo simulation", "FedAvg training loop", "Centralised baseline comparison", "Privacy/accuracy dashboard", "Communication-cost report"],
      implementationApproach: "Dataset partitioning → single-process federated simulator → multi-process FastAPI orchestration → noise experiments → dashboard and report.",
      expectedOutcome: "A reproducible platform showing within 2% of centralised accuracy while never moving raw records, with plotted privacy trade-offs.",
      applications: ["Multi-hospital studies", "Banking risk models", "Federated recommendation research"],
      futureEnhancements: ["Differential-privacy guarantees", "Secure aggregation", "Cross-silo FL on real hospital data"],
      skills: ["PyTorch", "Federated learning", "Experimental design", "Dockerised ML services"],
      milestones: [
        { week: "Weeks 1-4", title: "Data partitioning", details: "Non-IID splits of a public clinical dataset." },
        { week: "Weeks 5-9", title: "Federated trainer", details: "Server/client loop, aggregation, checkpointing." },
        { week: "Weeks 10-13", title: "Experiments", details: "Baselines, privacy noise, communication budgets." },
        { week: "Weeks 14-16", title: "Dashboard & report", details: "Visualisation and thesis-quality write-up." },
      ],
      careerRelevance: "Federated learning is a differentiator for AI/ML and privacy-engineering interviews.",
      tips: "Use a well-known public dataset (e.g. UCI or MIMIC-derived) and be honest about simulation scope.",
    },
  },
  {
    title: "Crowd-Sourced Public Transport Arrival Predictor",
    tagline: "GPS-strike based bus ETA model with rider feedback loop",
    domain: "Data Science", course: "B.Tech Computer Science & Engineering",
    difficulty: "Medium", category: "Data", estimatedHours: 400,
    languages: ["Python", "JavaScript"],
    description:
      "Riders contribute anonymous GPS pings that feed a time-of-day aware ETA model for city buses, with an API and a simple rider app showing live arrivals and prediction accuracy.",
    tech: ["Python", "Pandas", "FastAPI", "React", "PostgreSQL"],
    frameworks: ["FastAPI", "React"], tools: ["Pandas", "PostGIS", "Git", "Postman"],
    detail: {
      problemStatement: "Bus arrival boards are often missing or wrong, so riders cannot plan first/last-mile connections.",
      proposedSolution: "Ingest crowd-sourced GPS pings, match them to route shapes, and predict arrival from historical segment speeds conditioned on hour and weekday; serve ETAs through a public API.",
      fullDescription: "The system ingests crowd-sourced GPS pings, matches them to routes, and predicts arrival using historical segment speeds conditioned on hour and weekday. A FastAPI serves ETAs, a React app shows live arrivals, and an accuracy report compares predictions against held-out traces using MAE by time-of-day.",
      objectives: [
        "Build a privacy-preserving ping ingestion pipeline",
        "Map-match traces to route segments",
        "Train a segment-speed ETA model with time features",
        "Publish an API + rider UI with an MAE report",
      ],
      keyFeatures: ["Crowdsourced ping ingest", "Segment speed model", "Live ETA API", "Rider web app", "MAE accuracy report"],
      implementationApproach: "Ingest and clean → map matching → feature store → model training → FastAPI serving → React front end → held-out evaluation.",
      expectedOutcome: "An API with median MAE under 3 minutes on held-out data, plus a rider UI demoable on campus routes.",
      applications: ["City transit apps", "Campus shuttles", "Logistics ETA"],
      futureEnhancements: ["Crowding estimates", "Multimodal routing", "Driver app"],
      skills: ["Pandas", "Geospatial data", "API design", "Model evaluation"],
      milestones: [
        { week: "Weeks 1-3", title: "Data & map matching", details: "Ingest, cleaning, snap pings to routes." },
        { week: "Weeks 4-7", title: "Model", details: "Segment-speed ETA model with time-of-day features." },
        { week: "Weeks 8-11", title: "API & app", details: "ETA endpoints, live arrivals UI." },
        { week: "Weeks 12-15", title: "Accuracy study", details: "Held-out evaluation, rider feedback, report." },
      ],
      careerRelevance: "Classic data-science project with a real API and evaluation discipline that interviewers respect.",
      tips: "Report MAE by time-of-day — aggregate-only accuracy hides the interesting failures.",
    },
  },
  {
    title: "AR Campus Tour Guide",
    tagline: "Phone-camera campus exploration with landmark recognition",
    domain: "Augmented & Virtual Reality", course: "B.Tech Computer Science & Engineering",
    difficulty: "Medium", category: "AR / VR", estimatedHours: 340,
    languages: ["Dart", "Python"],
    description:
      "A mobile AR app that recognizes campus landmarks through the camera and overlays histories, directions and event information anchored to buildings.",
    tech: ["Flutter", "Python", "OpenCV", "Firebase"],
    frameworks: ["Flutter", "ARCore"], tools: ["Android Studio", "Firebase", "Git"],
    detail: {
      problemStatement: "New students and visitors struggle to find buildings and learn campus history without guided tours.",
      proposedSolution: "Image-based landmark recognition triggers anchored AR overlays (info cards, walking directions, events) rendered over the live camera view.",
      fullDescription: "Students implement image-based landmark recognition for a set of buildings, then anchor Flutter AR overlays (info cards, walking directions, upcoming events) to recognized views. The team curates content, measures recognition robustness across weather/lighting, and runs a usability test with freshers.",
      objectives: [
        "Capture a landmark image dataset across conditions",
        "Implement robust recognition with confidence gating",
        "Build anchored AR overlays and a CMS for content",
        "Run a usability test with first-year students",
      ],
      keyFeatures: ["Landmark recognition", "Anchored info cards", "Turn-by-turn walking hints", "Event overlays", "Content management via Firebase"],
      implementationApproach: "Dataset → recognition module → AR session wiring → content CMS → usability iteration.",
      expectedOutcome: "Recognising 8-10 hero landmarks reliably with a tested tour flow rated useful by freshers.",
      applications: ["Campus tours", "Museum guides", "Tourism apps"],
      futureEnhancements: ["Multi-language audio tours", "Indoor AR", "Social check-ins"],
      skills: ["Computer vision", "AR frameworks", "Content design", "Mobile UX"],
      milestones: [
        { week: "Weeks 1-4", title: "Recognition", details: "Capture landmark dataset, train/verify recognizer." },
        { week: "Weeks 5-8", title: "AR overlays", details: "Anchors, info cards, direction arrows." },
        { week: "Weeks 9-11", title: "Content & CMS", details: "Buildings, histories, events in Firebase." },
        { week: "Weeks 12-14", title: "Usability test", details: "Fresher trial, fixes, demo video." },
      ],
      careerRelevance: "AR development plus computer vision stands out for graphics and mobile roles.",
      tips: "Recognize 8–10 hero landmarks well rather than 50 unreliably.",
    },
  },
  {
    title: "Personal Finance Copilot with Anomaly Alerts",
    tagline: "Bank-statement intelligence that flags leaks and plans goals",
    domain: "Financial Technology", course: "B.Tech Computer Science & Engineering",
    difficulty: "Easy", category: "FinTech", estimatedHours: 300,
    languages: ["Python", "JavaScript"],
    description:
      "An app that parses bank statements, auto-categorises transactions, detects subscription creep and unusual spending, and projects savings toward user-defined goals.",
    tech: ["Python", "FastAPI", "React", "PostgreSQL", "scikit-learn"],
    frameworks: ["FastAPI", "React"], tools: ["Jupyter", "Postman", "Git"],
    detail: {
      problemStatement: "People lose money to forgotten subscriptions and silent spending drift they never see in statements.",
      proposedSolution: "Ingest CSV/OFX statements, categorise with a rules-plus-ML pipeline, and surface recurring charges, category spikes and goal forecasts on a dashboard.",
      fullDescription: "The tool ingests CSV/OFX statements, categorises transactions with a rules-plus-ML pipeline, and surfaces weekly insights: recurring charges, category spikes versus a rolling baseline, and goal progress forecasts. A React dashboard presents trends, and alerts notify users of anomalies above a configurable threshold.",
      objectives: [
        "Parse common statement formats robustly",
        "Build a categorisation pipeline with evaluation",
        "Detect subscriptions and spending anomalies",
        "Forecast goal progress with simple projections",
      ],
      keyFeatures: ["Statement import", "Auto-categorisation", "Subscription detection", "Anomaly alerts", "Goal forecasting"],
      implementationApproach: "Parsers → categoriser → anomaly engine → forecast module → dashboard; test on synthetic statements covering edge cases.",
      expectedOutcome: "A dashboard that categorises ≥90% of transactions correctly on a test set and flags planted anomalies.",
      applications: ["Personal finance", "Student budgeting", "SME expense audits"],
      futureEnhancements: ["Bank API sync", "Shared household budgets", "Investment tracker"],
      skills: ["Python", "Data cleaning", "Anomaly detection", "Dashboard design"],
      milestones: [
        { week: "Weeks 1-3", title: "Ingest & parsing", details: "CSV/OFX parsers, normalisation, privacy notes." },
        { week: "Weeks 4-7", title: "Categorisation", details: "Rules + classifier, evaluation on labelled data." },
        { week: "Weeks 8-11", title: "Insights engine", details: "Subscriptions, anomalies, forecasts." },
        { week: "Weeks 12-14", title: "Dashboard", details: "Trends UI, alerts, user testing." },
      ],
      careerRelevance: "FinTech fundamentals: data pipelines, anomaly detection and a polished product surface.",
      tips: "Never upload real statements anywhere in demos — use synthetic data.",
    },
  },
];

// ------------------------------------------------------------
async function ensureDomain(name) {
  const s = slug(name);
  const existing = await prisma.domain.findUnique({ where: { slug: s } });
  if (existing) return existing;
  const { icon, color } = styleFor(name);
  return prisma.domain.create({
    data: { name, slug: s, icon, color, description: `Projects under ${name}` },
  });
}

async function ensureTechnology(name) {
  const existing = await prisma.technology.findFirst({
    where: { name: { equals: name, mode: "insensitive" } },
  });
  if (existing) return existing;
  return prisma.technology.create({ data: { name } });
}

async function main() {
  console.log("Seeding IDEA PLOT catalog (v2)…");

  // ---- normalise legacy data (idempotent) -----------------
  await prisma.$executeRaw`UPDATE "ProjectIdea" SET difficulty='Easy' WHERE difficulty='Beginner'`;
  await prisma.$executeRaw`UPDATE "ProjectIdea" SET difficulty='Medium' WHERE difficulty='Intermediate'`;
  await prisma.$executeRaw`UPDATE "ProjectIdea" SET difficulty='Hard' WHERE difficulty='Advanced'`;
  await prisma.$executeRaw`UPDATE "UserPreference" SET value='Easy' WHERE key='defaultDifficulty' AND value='Beginner'`;
  await prisma.$executeRaw`UPDATE "UserPreference" SET value='Medium' WHERE key='defaultDifficulty' AND value='Intermediate'`;
  await prisma.$executeRaw`UPDATE "UserPreference" SET value='Hard' WHERE key='defaultDifficulty' AND value='Advanced'`;

  // ---- courses --------------------------------------------
  const courseIds = {};
  for (const c of COURSES) {
    const s = slug(c.name);
    const row = await prisma.course.upsert({
      where: { slug: s },
      create: { name: c.name, slug: s, icon: c.icon, description: c.description },
      update: { icon: c.icon, description: c.description },
    });
    courseIds[c.name] = row.id;
  }
  console.log(`  ✓ ${COURSES.length} courses`);

  // ---- domains + per-course collections -------------------
  let domainCount = 0;
  let linkCount = 0;
  const linkedDomainIds = new Set();

  for (const [courseName, names] of Object.entries(COURSE_DOMAINS)) {
    const courseId = courseIds[courseName];
    if (!courseId) continue;

    // rebuild this course's collection (authoritative list)
    await prisma.courseDomain.deleteMany({ where: { courseId } });

    const links = [];
    const seen = new Set();
    for (const name of names) {
      const key = name.toLowerCase();
      if (seen.has(key)) continue; // no duplicates inside a course
      seen.add(key);
      const d = await ensureDomain(name);
      domainCount++;
      linkedDomainIds.add(d.id);
      links.push({ courseId, domainId: d.id });
    }
    if (links.length) {
      await prisma.courseDomain.createMany({ data: links, skipDuplicates: true });
      linkCount += links.length;
    }
    console.log(`  ✓ ${courseName}: ${links.length} domains`);
  }

  // ---- technologies ---------------------------------------
  for (const [name] of TECHNOLOGIES) await ensureTechnology(name);
  console.log(`  ✓ ${TECHNOLOGIES.length} technologies`);

  // ---- starter projects (upsert by title) -----------------
  let created = 0;
  let updated = 0;

  for (const p of PROJECTS) {
    const domain = await ensureDomain(p.domain);
    const course = courseIds[p.course] ?? null;

    const existing = await prisma.projectIdea.findFirst({ where: { title: p.title } });

    let project;
    if (existing) {
      // same title may exist under a legacy domain/difficulty — update in place
      project = await prisma.projectIdea.update({
        where: { id: existing.id },
        data: {
          tagline: p.tagline,
          description: p.description,
          difficulty: p.difficulty,
          category: p.category,
          languages: p.languages,
          estimatedHours: p.estimatedHours,
          domainId: domain.id,
          courseId: course,
          source: "seed",
        },
      });
      updated++;
    } else {
      project = await prisma.projectIdea.create({
        data: {
          title: p.title,
          tagline: p.tagline,
          description: p.description,
          difficulty: p.difficulty,
          category: p.category,
          languages: p.languages,
          estimatedHours: p.estimatedHours,
          domainId: domain.id,
          courseId: course,
          source: "seed",
        },
      });
      created++;
    }

    // full brief (frameworks/tools live at project level in this seed)
    const d = p.detail;
    const frameworks = d.frameworks?.length ? d.frameworks : (p.frameworks || []);
    const tools = d.tools?.length ? d.tools : (p.tools || []);
    await prisma.projectDetail.upsert({
      where: { projectId: project.id },
      create: {
        projectId: project.id,
        problemStatement: d.problemStatement,
        proposedSolution: d.proposedSolution,
        fullDescription: d.fullDescription,
        objectives: d.objectives,
        keyFeatures: d.keyFeatures,
        implementationApproach: d.implementationApproach,
        expectedOutcome: d.expectedOutcome,
        applications: d.applications,
        futureEnhancements: d.futureEnhancements,
        skills: d.skills,
        frameworks,
        tools,
        milestones: d.milestones,
        careerRelevance: d.careerRelevance,
        tips: d.tips,
        generatedAt: null,
      },
      update: {
        problemStatement: d.problemStatement,
        proposedSolution: d.proposedSolution,
        fullDescription: d.fullDescription,
        objectives: d.objectives,
        keyFeatures: d.keyFeatures,
        implementationApproach: d.implementationApproach,
        expectedOutcome: d.expectedOutcome,
        applications: d.applications,
        futureEnhancements: d.futureEnhancements,
        skills: d.skills,
        frameworks,
        tools,
        milestones: d.milestones,
        careerRelevance: d.careerRelevance,
        tips: d.tips,
      },
    });

    // technology links
    const techRows = [];
    for (const techName of p.tech) {
      const t = await ensureTechnology(techName);
      techRows.push({ projectId: project.id, technologyId: t.id });
    }
    await prisma.projectTechnology.createMany({ data: techRows, skipDuplicates: true });
  }
  console.log(`  ✓ ${PROJECTS.length} starter projects (${created} new, ${updated} upgraded)`);

  // ---- clean orphan domains (not linked, no projects, no user picks)
  const all = await prisma.domain.findMany({
    include: { courses: true, ideas: true, users: true },
  });
  let removed = 0;
  for (const d of all) {
    if (!d.courses.length && !d.ideas.length && !d.users.length) {
      await prisma.domain.delete({ where: { id: d.id } });
      removed++;
    }
  }
  console.log(`  ✓ cleanup: ${removed} orphan domains removed`);

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
