export function pexDisclaimer(language) {
  if (language === 'hi') return 'Pex AI से गलती हो सकती है। ज़रूरी जानकारी दोबारा जाँच लें।';
  if (language === 'hinglish') {
    return 'Pex AI se galti ho sakti hai. Zaroori jaankari dobara check kar lein.';
  }
  return 'Pex AI can make mistakes. Please re-check important information.';
}

export function detectPexLanguage(text) {
  const value = String(text || '');
  const letters = value.replace(/[^A-Za-z\p{Script=Devanagari}]/gu, '');
  const devanagari = (value.match(/\p{Script=Devanagari}/gu) || []).length;
  if (letters.length && devanagari / letters.length >= 0.3) return 'hi';
  if (/\b(aaj|kal|kitne|hai|hain|kya|dikhao|batao)\b/i.test(value)) return 'hinglish';
  return 'en';
}
