const fs = require('node:fs/promises');
const path = require('node:path');
const { atomicJsonWrite } = require('./logger');

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

async function readEvents(dir, segment) {
  const file = path.join(dir, segment.file);
  try { return (await fs.readFile(file, 'utf8')).split('\n').filter(Boolean).map(line => JSON.parse(line)); }
  catch { return []; }
}

async function exportProcess(processDir, summary) {
  const segments = [];
  let all = [];
  for (const segment of summary.segments) {
    const events = await readEvents(processDir, segment);
    segments.push({ ...segment, events });
    all = all.concat(events);
  }
  all.sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)));
  const output = { ...summary, eventCount: all.length, segmentCount: summary.segments.length, generatedAt: new Date().toISOString() };
  await atomicJsonWrite(path.join(processDir, 'resumo.json'), output);
  const rows = all.map(event => `<li><time>${esc(event.timestamp)}</time> <strong>${esc(event.type)}</strong> <span>${esc(event.page?.title || event.page?.url || '')}</span><details><summary>Detalhes técnicos</summary><pre>${esc(JSON.stringify(event, null, 2))}</pre></details></li>`).join('\n');
  const segmentCards = segments.map(s => `<section><h3>${esc(s.id)} — ${esc(s.status)}</h3><p>Início: ${esc(s.startedAt)} | Fim: ${esc(s.endedAt || 'em aberto')} | Eventos: ${s.events.length}</p></section>`).join('\n');
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Relatório ${esc(summary.processId)}</title><style>body{font:15px system-ui;max-width:1100px;margin:2rem auto;padding:0 1rem;color:#17202a}header,section{border:1px solid #d5dbe0;border-radius:8px;padding:1rem;margin:1rem 0}li{padding:.65rem 0;border-bottom:1px solid #eee}time{color:#52606d;font-family:monospace;margin-right:.5rem}pre{white-space:pre-wrap;background:#f6f8fa;padding:1rem;overflow:auto}.badge{display:inline-block;background:#e8f1ff;padding:.25rem .5rem;border-radius:1rem}</style></head><body><header><h1>${esc(summary.name)}</h1><p class="badge">${esc(summary.status)}</p><p><b>Processo:</b> ${esc(summary.processId)}<br><b>Descrição:</b> ${esc(summary.description || '—')}<br><b>Início:</b> ${esc(summary.startedAt)}<br><b>Conclusão:</b> ${esc(summary.finishedAt || '—')}<br><b>Segmentos:</b> ${summary.segments.length} | <b>Eventos:</b> ${all.length}</p><p><b>Observação inicial:</b> ${esc(summary.initialNote || '—')}</p></header><h2>Segmentos</h2>${segmentCards}<h2>Linha do tempo</h2><ol>${rows || '<li>Nenhum evento registrado.</li>'}</ol></body></html>`;
  await fs.writeFile(path.join(processDir, 'relatorio.html'), html, 'utf8');
  return { ...output, events: all };
}

module.exports = { exportProcess };
