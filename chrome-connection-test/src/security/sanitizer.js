function sanitizeUrl(value) {
  if (typeof value !== 'string' || value.length === 0) return '(indisponível)';
  try {
    const url = new URL(value);
    url.search = '';
    url.hash = '';
    return url.toString();
  } catch {
    return '(URL não exibida: formato inválido)';
  }
}

module.exports = { sanitizeUrl };
