// ============================================================
//  SITE CONFIGURATION — Edit this file to manage users
// ============================================================

const SITE_CONFIG = {
  // Site name shown in the header / browser tab
  siteName: "Inventory Manager — Ojas",

  // ─── USER WHITELIST ──────────────────────────────────────
  // Add or remove users here.
  // Format: "username": "password"
  // Usernames are case-insensitive; passwords are case-sensitive.
  users: {
    "admin":"admin@123",
    "jacob":"jacob@2024",
    "pratyush":"pratyush@2025",
    "iniya":"iniya@2025",
    "aadyant":"aadyant@2025",
    "rishabh":"rishabh@2025",
    "dharmin":"dharmin@2025",
    "sneha":"sneha@2025",
    "trushank":"trushank@2025",
    "saketh":"saketh@2025",
    "manas":"manas@2025",
    "aarsh":"aarsh@2025",
    "aditya":"aditya@2025",
    "abhinav":"abhinav@2025",
    "anirudh":"anirudh@2025",
    "arfan":"arfan@2025",
    "jerin":"jerin@2025",
    "kartik":"kartik@2025",
    "mayaank":"mayaank@2025",
    "naveen":"naveen@2025",
    "rahulr":"rahulr@2025",
    "rahulb":"rahulb@2025",
    "sattesh":"sattesh@2025",
    "shashwat":"shashwat@2025",
    "shoumik":"shoumik@2025",
    "shuchita":"shuchita@2025",
    "tanuj":"tanuj@2025",
    "vijay":"vijay@2025",
    "yash":"yash@2025",
    // Add more users below:
    // "john":  "John#Pass1",
  },

  // ─── OFFICIAL COMPETITION RULEBOOKS ──────────────────────
  // Configure hosted rulebook webpages and PDF download links here.
  // Team leads can edit the URLs below to link directly to the hosted webpages.
  rulebooks: {
    fsg: {
      title: "FSG Rulebook",
      competition: "Formula Student Germany",
      season: "Season 2025 / 2026",
      description: "Formula Student Germany official technical regulations, EV tractive system rules, driverless autonomous standards, and structural SES compliance.",
      webpageUrl: "https://www.formulastudent.de/events/rules/",
      pdfUrl: "https://www.formulastudent.de/events/rules/"
    },
    formulaBharat: {
      title: "Formula Bharat Rulebook",
      competition: "Formula Bharat Electric",
      season: "Season 2025 / 2026",
      description: "Formula Bharat official technical regulations, EV powertrain safety standards, accumulator container rules, and SES structural templates.",
      webpageUrl: "https://www.formulabharat.com/downloads/",
      pdfUrl: "https://www.formulabharat.com/downloads/"
    }
  },

  // ─── SESSION ─────────────────────────────────────────────
  // How many minutes before the user is auto-logged out (0 = never)
  sessionTimeoutMinutes: 60,
};
