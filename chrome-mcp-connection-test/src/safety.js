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

function readPages(result) {
  const structuredPages = result && result.structuredContent && Array.isArray(result.structuredContent.pages)
    ? result.structuredContent.pages
    : [];
  if (structuredPages.length > 0) return normalizePages(structuredPages);

  const text = result && Array.isArray(result.content)
    ? result.content.filter((block) => block && block.type === 'text').map((block) => block.text).join('\n')
    : '';
  return normalizePages(parseTextPages(text));
}

function normalizePages(pages) {
  return pages
    .filter((page) => page && Number.isInteger(page.id))
    .map((page) => ({
      id: page.id,
      title: typeof page.title === 'string' ? page.title : '(sem título)',
      url: sanitizeUrl(page.url),
      selected: page.selected === true
    }));
}

function parseTextPages(text) {
  const pages = [];
  for (const line of String(text).split(/\r?\n/)) {
    const match = line.match(/^\s*(\d+):\s*(.*?)\s*\((https?:\/\/.*)\)(?:\s+\[selected\])?\s*$/);
    if (!match) continue;
    const id = Number(match[1]);
    const label = match[2].trim();
    const url = match[3];
    const title = label === url ? '(sem título)' : label;
    pages.push({ id, title, url, selected: /\[selected\]\s*$/.test(line) });
  }
  return pages;
}

module.exports = { sanitizeUrl, readPages };
