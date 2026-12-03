const readline = require('node:readline');
const { ProcessManager, listRecoverable } = require('../process/process-manager');
const { launchIsolatedBrowser } = require('../browser/chrome');
const { BrowserMonitor } = require('../browser/browser-monitor');

const ask = (rl, question) => new Promise(resolve => rl.question(question, answer => resolve(answer.trim())));
const clean = value => value.replace(/\s+/g, ' ').trim();

function printHelp() { console.log('\nComandos: PAUSAR, RETOMAR, STATUS, AJUDA, FINALIZAR.\nPAUSAR descarta eventos do intervalo; FINALIZAR encerra definitivamente o processo.\n'); }
function printStatus(status) { console.log(`\nEstado: ${status.status}\nProcesso: ${status.processId}\nProcedimento: ${status.name}\nSegmento: ${status.currentSegment?.id || '—'}\nInício: ${status.startedAt}\nÚltima atividade: ${status.currentSegment?.lastActivityAt || '—'}\nEventos: ${status.eventCount}\n`); }

async function run() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  let manager; let context; let monitor; let exiting = false;
  const close = async (interrupted = false) => { if (exiting) return; exiting = true; try { if (interrupted && manager) await manager.interrupt(); if (monitor) await monitor.stop(); if (context) await context.close(); } finally { rl.close(); } };
  process.once('SIGINT', async () => { console.log('\nEncerramento solicitado. O estado será preservado.'); await close(true); process.exit(0); });
  console.log('\n========================================\n        PROCESS RECORDER\n========================================\n');
  const recoverable = await listRecoverable();
  if (recoverable.length) console.log(`Há ${recoverable.length} processo(s) pausado(s) ou interrompido(s) disponível(is) para retomada.`);
  console.log('1 - Iniciar nova gravação\n2 - Retomar gravação existente\n3 - Consultar gravação em andamento\n4 - Ajuda');
  const option = clean(await ask(rl, '\nDigite a opção desejada: '));
  if (option === '4') { printHelp(); await close(); return; }
  if (option === '3') { if (recoverable.length) recoverable.forEach((p, i) => console.log(`${i + 1}. ${p.processId} — ${p.name} — ${p.status} — ${p.eventCount} eventos`)); else console.log('Nenhuma gravação pausada ou interrompida encontrada.'); await close(); return; }
  manager = new ProcessManager();
  if (option === '2') {
    if (!recoverable.length) { console.log('Nenhum processo disponível para retomada.'); await close(); return; }
    recoverable.forEach((p, i) => console.log(`${i + 1}. ${p.processId} — ${p.name} — ${p.status}`));
    const choice = Number(await ask(rl, 'Escolha o número do processo: ')); const selected = recoverable[choice - 1];
    if (!selected) { console.log('Escolha inválida.'); await close(); return; }
    manager.summary = selected; manager.dir = require('node:path').join(manager.root, selected.processId); await manager.openExisting(selected.processId);
  } else if (option === '1') {
    const name = clean(await ask(rl, 'Nome ou identificação do procedimento: '));
    if (!name) { console.log('O nome é obrigatório.'); await close(); return; }
    const description = clean(await ask(rl, 'Breve descrição (opcional): '));
    const initialNote = clean(await ask(rl, 'Observação inicial (opcional): '));
    await manager.create({ name, description, initialNote });
  } else { console.log('Opção inválida.'); await close(); return; }

  context = await launchIsolatedBrowser(manager.summary.processId);
  const page = context.pages()[0] || await context.newPage();
  monitor = new BrowserMonitor(context, event => manager.record(event));
  await monitor.start();
  if (!page.url() || page.url() === 'about:blank') await page.goto('about:blank');
  console.log(`\nGravação ${manager.summary.processId} iniciada. Chrome isolado aberto. Digite AJUDA para comandos.`);
  while (!exiting) {
    const command = clean(await ask(rl, '\n> ')).toUpperCase();
    if (command === 'AJUDA') printHelp();
    else if (command === 'STATUS') printStatus(manager.currentStatus());
    else if (command === 'PAUSAR') {
      if (manager.summary.status !== 'gravando') { console.log('A gravação não está ativa.'); continue; }
      const reason = clean(await ask(rl, 'Motivo da pausa (opcional): ')); await manager.record({ type: 'segment_paused', timestamp: new Date().toISOString(), page: {}, note: reason || undefined }); await monitor.pause(); await manager.pause(reason); console.log('Gravação pausada; eventos do intervalo serão descartados.');
    } else if (command === 'RETOMAR') {
      if (manager.summary.status === 'finalizado') { console.log('Processo finalizado não pode ser retomado.'); continue; }
      const note = clean(await ask(rl, 'Observação da retomada (opcional): ')); await manager.resume(note); await monitor.resume(); console.log(`Novo segmento ${manager.currentStatus().currentSegment.id} iniciado.`);
    } else if (command === 'FINALIZAR') {
      await monitor.stop(); const result = await manager.finalize(); console.log(`Processo finalizado. Arquivos armazenados em: ${manager.dir}\nRelatório: ${require('node:path').join(manager.dir, 'relatorio.html')}\n${result.eventCount} eventos registrados.`); await close();
    } else if (command) console.log('Comando inválido. Digite AJUDA para ver as opções.');
  }
}
module.exports = { run };
