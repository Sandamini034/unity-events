// Central configuration. Reads Vite environment variables (see .env.example).
const env = import.meta.env;

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};

// When no Firebase keys are configured, the app runs in demo mode:
// everything is stored in this browser, starting empty apart from one login.
export const IS_DEMO = !firebaseConfig.apiKey || !firebaseConfig.projectId;

// Use the Firebase Emulator Suite on this computer (for testing only)
export const USE_EMULATORS = env.VITE_FIREBASE_EMULATORS === "true";

export const TRANSLATE_KEY =
  env.VITE_GEMINI_API_KEY || env.VITE_GOOGLE_TRANSLATE_API_KEY || "";
export const TRANSLATION_PROVIDER =
  env.VITE_TRANSLATION_PROVIDER ||
  (env.VITE_GEMINI_API_KEY ? "gemini" : TRANSLATE_KEY ? "google" : "mymemory");

export const LANGS = ["en", "si", "ta"];
export const LANG_LABELS = { en: "English", si: "සිංහල", ta: "தமிழ்" };
export const LANG_SHORT = { en: "EN", si: "සිං", ta: "தமி" };
export const LANG_LOCALES = { en: "en-LK", si: "si-LK", ta: "ta-LK" };
