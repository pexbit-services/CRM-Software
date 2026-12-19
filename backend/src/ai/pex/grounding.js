function collectFacts(toolResults) {
  const text = JSON.stringify(toolResults || []).toLowerCase();
  return text;
}

export function extractClaims(answer) {
  const text = String(answer || '');
  const numbers = [...text.matchAll(/\b\d[\d,]*\b/g)].map((m) => m[0].replace(/,/g, ''));
  const names = [...text.matchAll(/\b[A-Z][a-z]{2,}\b/g)].map((m) => m[0]);
  return { numbers, names };
}

export function verifyGrounding(answer, toolResults) {
  const haystack = collectFacts(toolResults);
  const { numbers, names } = extractClaims(answer);
  const missing = [];
  for (const num of numbers) {
    if (!haystack.includes(num.toLowerCase())) missing.push(num);
  }
  for (const name of names) {
    if (
      [
        'Pex',
        'The',
        'Today',
        'Your',
        'Mujhe',
        'Aaj',
        'Kal',
        'Main',
        'Here',
        'Found',
        'Checking',
      ].includes(name)
    ) {
      continue;
    }
    if (!haystack.includes(name.toLowerCase())) missing.push(name);
  }
  return { ok: missing.length === 0, missing };
}

export function honestFallback(language) {
  if (language === 'hi') return 'मैं इसकी पुष्टि नहीं कर सका।';
  if (language === 'hinglish') return 'Main iski pushti nahi kar saka.';
  return 'I could not confirm this.';
}
