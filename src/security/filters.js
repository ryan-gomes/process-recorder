const SENSITIVE = /pass(word)?|senha|token|secret|captcha|auth|authorization|cookie|session|storage|cpf|cnpj|rg|documento|fiscal|finance|banco|conta|ag[eê]ncia|card|cart[aã]o|cvv|email|e-mail|telefone|phone|celular|address|endere[cç]o|upload|arquivo|file|certid[aã]o|chave|pin|otp|c[oó]digo|nascimento|birth/i;

function sanitizeUrl(raw) {
  try {
    const url = new URL(raw);
    return { url: `${url.protocol}//${url.host}${url.pathname}`, domain: url.hostname };
  } catch {
    return { url: '[URL inválida]', domain: null };
  }
}

function isSensitiveField(meta = {}) {
  const haystack = [meta.type, meta.name, meta.id, meta.autocomplete, meta.placeholder, meta.label].filter(Boolean).join(' ');
  return meta.hidden === true || SENSITIVE.test(haystack) || meta.type === 'file' || meta.type === 'password';
}

function safeValue(meta = {}, value) {
  if (value === undefined || value === null || isSensitiveField(meta)) return undefined;
  if (meta.type === 'checkbox' || meta.type === 'radio') return Boolean(value);
  if (meta.type === 'select-one') return typeof value === 'string' && value.length <= 120 ? value : undefined;
  if (typeof value !== 'string' || value.length > 120) return undefined;
  // Valores desconhecidos são omitidos. Apenas valores triviais e claramente não sensíveis entram.
  if (!value.trim() || SENSITIVE.test(value)) return undefined;
  return value.trim();
}

function compactText(value, max = 180) {
  if (typeof value !== 'string') return undefined;
  const text = value.replace(/\s+/g, ' ').trim();
  return text ? text.slice(0, max) : undefined;
}

module.exports = { sanitizeUrl, isSensitiveField, safeValue, compactText };
