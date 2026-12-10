// Translation service (F6, F8, section 10.4).
// A message is translated ONCE, when it is sent, into the other two
// languages, and the translations are saved with it.

import { TRANSLATE_KEY, TRANSLATION_PROVIDER, LANGS } from "./config";

// Detect the language from the script used. Sinhala and Tamil have their
// own Unicode blocks, so this is reliable for the three languages we support.
export function detectLanguage(text = "") {
  let si = 0;
  let ta = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0);
    if (c >= 0x0d80 && c <= 0x0dff) si++;
    else if (c >= 0x0b80 && c <= 0x0bff) ta++;
  }
  if (si === 0 && ta === 0) return "en";
  return si >= ta ? "si" : "ta";
}

async function googleTranslate(text, from, to) {
  const res = await fetch(
    `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(
      TRANSLATE_KEY
    )}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: text,
        source: from,
        target: to,
        format: "text",
      }),
    }
  );
  if (!res.ok) throw new Error("Translation failed: " + res.status);
  const json = await res.json();
  return decodeEntities(json.data.translations[0].translatedText);
}

const MM_CODES = { en: "en-GB", si: "si-LK", ta: "ta-LK" };
const SCRIPT = {
  en: /[a-z]/i,
  si: /\p{Script=Sinhala}/u,
  ta: /\p{Script=Tamil}/u,
};

async function myMemoryTranslate(text, from, to) {
  // Emoji or numbers only: nothing to translate
  if (!/\p{L}/u.test(text)) return text;

  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text
  )}&langpair=${MM_CODES[from]}|${MM_CODES[to]}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Translation failed: " + res.status);
  const json = await res.json();
  if (Number(json?.responseStatus) !== 200) throw new Error("No translation");

  const matches = Array.isArray(json.matches) ? json.matches : [];
  const candidates = [
    // 1. machine translation, if MyMemory included one
    ...matches
      .filter((m) => m["created-by"] === "MT!")
      .map((m) => m.translation),
    // 2. MyMemory's own top pick
    json.responseData?.translatedText,
    // 3. other close matches
    ...matches.filter((m) => Number(m.match) >= 0.9).map((m) => m.translation),
  ];

  // Take the first one written in the right script
  const out = candidates
    .filter(Boolean)
    .map(decodeEntities)
    .find((s) => SCRIPT[to].test(s) && !/MYMEMORY WARNING/i.test(s));

  if (!out) throw new Error("No translation");
  return out;
}

function decodeEntities(s) {
  if (typeof document === "undefined") return s;
  const el = document.createElement("textarea");
  el.innerHTML = s;
  return el.value;
}

/**
 * Translate text into all three languages.
 * @returns {Promise<{original: string, translations: {en,si,ta}, failed: boolean}>}
 */

const PHRASES = {
  hello: { si: "ආයුබෝවන්", ta: "வணக்கம்" },
  hi: { si: "ආයුබෝවන්", ta: "வணக்கம்" },
  "good morning": { si: "සුභ උදෑසනක්", ta: "காலை வணக்கம்" },
  "thank you": { si: "ස්තූතියි", ta: "நன்றி" },
  thanks: { si: "ස්තූතියි", ta: "நன்றி" },
};

export async function translateAll(text, from = detectLanguage(text)) {
  const translations = { [from]: text };
  let failed = false;
  const targets = LANGS.filter((l) => l !== from);
  await Promise.all(
    targets.map(async (to) => {
      try {
        const key = text
          .trim()
          .toLowerCase()
          .replace(/[!.?,]+$/, "");
        const fixed = from === "en" ? PHRASES[key]?.[to] : null;

        if (fixed) {
          translations[to] = fixed;
        } else {
          if (TRANSLATION_PROVIDER === "none") throw new Error("off");
          translations[to] =
            TRANSLATION_PROVIDER === "google"
              ? await googleTranslate(text, from, to)
              : await myMemoryTranslate(text, from, to);
        }
      } catch {
        failed = true;
        translations[to] = null;
      }
    })
  );
  return { original: from, translations, failed };
}

// Pick the best text for a reader
export function textFor(item, lang) {
  if (!item) return "";
  return item.translations?.[lang] || item.text || "";
}
