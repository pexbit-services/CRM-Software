const HINGLISH = [
  'aaj',
  'kal',
  'parso',
  'kitne',
  'kitna',
  'hai',
  'hain',
  'kya',
  'kaun',
  'mera',
  'meri',
  'dikhao',
  'batao',
  'hafte',
  'mahine',
  'baaki',
  'dikhao',
];

export function detectLanguageHint(text) {
  const value = String(text || '');
  const letters = value.replace(/[^A-Za-z\p{Script=Devanagari}]/gu, '');
  const devanagari = (value.match(/\p{Script=Devanagari}/gu) || []).length;
  const ratio = letters.length ? devanagari / letters.length : 0;
  if (ratio >= 0.3) return 'hi';
  const lower = value.toLowerCase();
  const hits = HINGLISH.filter((word) => new RegExp(`\\b${word}\\b`, 'i').test(lower)).length;
  if (hits >= 1 && /[a-z]/i.test(value)) return 'hinglish';
  return 'en';
}

export function disclaimerFor(language) {
  if (language === 'hi') return 'Pex AI से गलती हो सकती है। ज़रूरी जानकारी दोबारा जाँच लें।';
  if (language === 'hinglish') {
    return 'Pex AI se galti ho sakti hai. Zaroori jaankari dobara check kar lein.';
  }
  return 'Pex AI can make mistakes. Please re-check important information.';
}

export function stepText(language, key, detail = '') {
  const packs = {
    en: {
      understand: 'Understanding your question',
      followups: "Checking today's follow-ups",
      calls: detail ? `Looking at ${detail}'s calls` : 'Looking at calls',
      numbers: 'Checking the numbers',
      verify: 'Double-checking the numbers',
      write: 'Writing the answer',
      customers: 'Looking up customers',
      notes: 'Searching your notes',
      summary: 'Checking the call summary',
    },
    hi: {
      understand: 'आपका सवाल समझ रहे हैं',
      followups: 'आज के फॉलो-अप देख रहे हैं',
      calls: detail ? `${detail} की कॉल देख रहे हैं` : 'कॉल देख रहे हैं',
      numbers: 'आंकड़े जाँच रहे हैं',
      verify: 'आंकड़े दोबारा जाँच रहे हैं',
      write: 'जवाब लिख रहे हैं',
      customers: 'ग्राहक ढूँढ रहे हैं',
      notes: 'आपके नोट्स खोज रहे हैं',
      summary: 'कॉल सार देख रहे हैं',
    },
    hinglish: {
      understand: 'Aapka sawal samajh rahe hain',
      followups: 'Aaj ke follow-ups dekh rahe hain',
      calls: detail ? `${detail} ki calls dekh rahe hain` : 'Calls dekh rahe hain',
      numbers: 'Numbers check kar rahe hain',
      verify: 'Numbers dobara check kar rahe hain',
      write: 'Jawab likh rahe hain',
      customers: 'Customers dhoondh rahe hain',
      notes: 'Aapke notes search kar rahe hain',
      summary: 'Call summary dekh rahe hain',
    },
  };
  const pack = packs[language] || packs.en;
  return pack[key] || pack.understand;
}

const DEV_MAP = {
  अ: 'a',
  आ: 'aa',
  इ: 'i',
  ई: 'ee',
  उ: 'u',
  ए: 'e',
  ओ: 'o',
  क: 'k',
  ख: 'kh',
  ग: 'g',
  च: 'ch',
  ज: 'j',
  ट: 't',
  ड: 'd',
  त: 't',
  द: 'd',
  न: 'n',
  प: 'p',
  ब: 'b',
  म: 'm',
  य: 'y',
  र: 'r',
  ल: 'l',
  व: 'v',
  स: 's',
  ह: 'h',
  ' ': ' ',
};

export function normalizePersonName(name) {
  const raw = String(name || '')
    .trim()
    .toLowerCase();
  let out = '';
  for (const ch of raw) {
    out += DEV_MAP[ch] || ch;
  }
  return out
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
