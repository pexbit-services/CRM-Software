function rate(name, fallback) {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function creditRates(modelKey) {
  const key = String(modelKey || 'standard').toUpperCase();
  return {
    inputPerThousand: rate(`PEX_CREDIT_RATE_${key}_INPUT`, 1),
    outputPerThousand: rate(`PEX_CREDIT_RATE_${key}_OUTPUT`, 1),
  };
}

export function creditsFromTokens(modelKey, inputTokens, outputTokens) {
  const rates = creditRates(modelKey);
  const input = Math.max(0, Number(inputTokens) || 0);
  const output = Math.max(0, Number(outputTokens) || 0);
  const raw = (input / 1000) * rates.inputPerThousand + (output / 1000) * rates.outputPerThousand;
  return Math.max(1, Math.ceil(raw));
}
