/**
 * firebase.js — Firebase Initialization
 *
 * ⚠️  IMPORTANT — SETUP REQUIRED:
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. Go to https://console.firebase.google.com
 * 2. Create a project → Add a Web App → Copy the firebaseConfig object
 * 3. Replace the placeholder values below with your actual config
 * 4. Enable Authentication → Email/Password in Firebase Console
 * 5. Create Firestore Database (start in test mode)
 * 6. Create an admin user: Authentication → Users → Add User
 * ─────────────────────────────────────────────────────────────────────────────
 */

// ============================================================
//  FIREBASE CONFIG — Project: vpinfo-adfdc
// ============================================================
const firebaseConfig = {
  apiKey:            "AIzaSyAynOy-7mHL32kDvXJFuH6KGuAVpxI4-dg",
  authDomain:        "vpinfo-adfdc.firebaseapp.com",
  projectId:         "vpinfo-adfdc",
  storageBucket:     "vpinfo-adfdc.firebasestorage.app",
  messagingSenderId: "598874112776",
  appId:             "1:598874112776:web:51973b9c8f2bebb79122bd",
  measurementId:     "G-TRG86Z14N1"
};
// ============================================================

/**
 * Check if a real Firebase config has been provided.
 * While placeholder values exist, the app will run in "offline / demo mode"
 * using the built-in default data defined in script.js.
 */
const FIREBASE_CONFIGURED = firebaseConfig.apiKey !== "YOUR_API_KEY";

let db   = null;
let auth = null;

if (FIREBASE_CONFIGURED) {
  try {
    firebase.initializeApp(firebaseConfig);
    db   = firebase.firestore();
    auth = firebase.auth();

    // Enable offline persistence so the site works even when briefly offline
    db.enablePersistence({ synchronizeTabs: true }).catch((err) => {
      if (err.code === "failed-precondition") {
        console.warn("Firestore persistence: multiple tabs open.");
      } else if (err.code === "unimplemented") {
        console.warn("Firestore persistence: browser not supported.");
      }
    });

    console.log("%c✅ Firebase connected successfully!", "color:#4ade80;font-weight:bold;");
  } catch (e) {
    console.error("Firebase initialization error:", e);
  }
} else {
  console.warn(
    "%c⚠️  Firebase not configured — running in demo mode.\n" +
    "Edit firebase.js and paste your firebaseConfig to enable live data.",
    "color:#facc15;font-weight:bold;"
  );
}
