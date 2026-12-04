const fs = require('node:fs/promises');
const path = require('node:path');
const readline = require('node:readline');
const { atomicJsonWrite } = require('../reports/logger');
const { exportProcess } = require('../reports/exporter');

const root = path.resolve(process.cwd(), 'dados', 'processos');
const ask = (rl, question) => new Promise(resolve => rl.question(question, answer => resolve(answer.trim())));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function activeProcesses() {
  try {
    const entries = await fs.readdir(root, { withFileTypes: true }); const result = [];
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      try {
        const summary = JSON.parse(await fs.readFile(path.join(root, entry.name, 'resumo.json'), 'utf8'));
        if (summary.status === 'gravando') result.push({ ...summary, dir: path.join(root, entry.name) });
      } catch { /* diretórios incompletos são ignorados */ }
    }
    return result;
  } catch { return []; }
}

async function forceComplete(item, action) {
  const file = path.join(item.dir, 'resumo.json');
  const summary = JSON.parse(await fs.readFile(file, 'utf8'));
  if (summary.status !== 'gravando') return summary;
  const segment = summary.segments.at(-1);
  if (segment) { segment.status = action === 'finalize' ? 'finalizado' : 'interrompido'; segment.endedAt = new Date().toISOString(); }
  summary.status = action === 'finalize' ? 'finalizado' : 'interrompido';
  if (action === 'finalize') summary.finishedAt = new Date().toISOString();
  await atomicJsonWrite(file, summary);
  if (action === 'finalize') return exportProcess(item.dir, summary);
  return summary;
}

async function waitForApplication(item, action) {
  for (let attempt = 0; attempt < 16; attempt += 1) {
    await sleep(500);
    try {
      const summary = JSON.parse(await fs.readFile(path.join(item.dir, 'resumo.json'), 'utf8'));
      if (summary.status !== 'gravando') return summary;
    } catch { break; }
  }
  console.log('A aplicação principal não confirmou a solicitação; executando encerramento direto do resumo.');
  return forceComplete(item, action);
}

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const active = await activeProcesses();
  if (!active.length) { console.log('Nenhuma gravação ativa foi encontrada.'); rl.close(); return; }
  console.log('\nGravações ativas:'); active.forEach((item, index) => console.log(`${index + 1} - ${item.processId} — ${item.name} — ${item.eventCount} eventos`));
  const item = active[Number(await ask(rl, 'Escolha a gravação: ')) - 1];
  if (!item) { console.log('Escolha inválida.'); rl.close(); return; }
  console.log('\n1 - Finalizar e gerar o relatório\n2 - Interromper e preservar o estado para retomada');
  const actionInput = await ask(rl, 'Escolha a ação: ');
  if (!['1', '2'].includes(actionInput)) { console.log('Ação cancelada.'); rl.close(); return; }
  const action = actionInput === '1' ? 'finalize' : 'interrupt';
  await fs.writeFile(path.join(item.dir, 'controle.json'), JSON.stringify({ action, requestedAt: new Date().toISOString() }) + '\n', 'utf8');
  const result = await waitForApplication(item, action);
  console.log(result.status === 'finalizado' ? 'Gravação finalizada e relatório atualizado.' : 'Gravação interrompida e disponível para retomada.');
  rl.close();
}

main().catch(error => { console.error(`Erro: ${error.message}`); process.exitCode = 1; });
