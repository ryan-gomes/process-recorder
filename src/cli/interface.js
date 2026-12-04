const readline = require('node:readline');
const path = require('node:path');
const fs = require('node:fs/promises');
const { ProcessManager, listRecoverable } = require('../process/process-manager');
const { launchBrowser, configuredProfilePath } = require('../browser/chrome');
const { BrowserMonitor } = require('../browser/browser-monitor');

const ask = (rl, question) => new Promise(resolve => rl.question(question, answer => resolve(answer.trim())));
const clean = value => value.replace(/\s+/g, ' ').trim();

function printHelp() {
  console.log('\nAJUDA\n1 - Pausar: interrompe a captura e descarta eventos do intervalo.\n2 - Retomar: cria um novo segmento.\n3 - Status: mostra o estado atual.\n4 - Ajuda: mostra esta explicação.\n5 - Finalizar: encerra definitivamente e gera o relatório.\n\nEsta janela do Process Recorder é o controle da gravação. Se ela ficar atrás do Chrome, use Alt+Tab para voltar a ela. Para uma parada de emergência, execute PARAR-GRAVACAO.bat.\n');
}
function printStatus(status) {
  console.log(`\nSTATUS\nEstado: ${status.status}\nProcesso: ${status.processId}\nProcedimento: ${status.name}\nSegmento: ${status.currentSegment?.id || '—'}\nInício: ${status.startedAt}\nÚltima atividade: ${status.currentSegment?.lastActivityAt || '—'}\nEventos: ${status.eventCount}\n`);
}
function printRecordingMenu(status) {
  console.log('\n========================================');
  console.log('        CONTROLE DA GRAVAÇÃO');
  console.log('========================================');
  console.log(`Processo: ${status.processId} | Estado: ${status.status}`);
  console.log('1 - Pausar gravação');
  console.log('2 - Retomar gravação');
  console.log('3 - Consultar status');
  console.log('4 - Ajuda');
  console.log('5 - Finalizar gravação');
}

async function run() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  let manager; let context; let monitor; let exiting = false; let controlTimer; let handlingExternalStop = false;
  const close = async (interrupted = false) => {
    if (exiting) return;
    exiting = true;
    try {
      if (controlTimer) clearInterval(controlTimer);
      if (interrupted && manager) await manager.interrupt();
      if (monitor) await monitor.stop();
      if (context) await context.close();
    } finally { rl.close(); }
  };
  process.once('SIGINT', async () => { console.log('\nEncerramento solicitado. O estado será preservado.'); await close(true); process.exit(0); });

  console.log('\n========================================\n        PROCESS RECORDER\n========================================\n');
  console.log(`Perfil configurado: ${configuredProfilePath()}`);
  console.log('O Chrome pessoal pode permanecer aberto. Não abra outra instância usando o perfil acima.');
  const recoverable = await listRecoverable();
  if (recoverable.length) console.log(`Há ${recoverable.length} processo(s) pausado(s) ou interrompido(s) disponível(is) para retomada.`);
  console.log('1 - Iniciar nova gravação\n2 - Retomar gravação existente\n3 - Consultar gravações disponíveis\n4 - Ajuda');
  const option = clean(await ask(rl, '\nDigite o número da opção: '));
  if (option === '4') { printHelp(); await close(); return; }
  if (option === '3') { if (recoverable.length) recoverable.forEach((p, i) => console.log(`${i + 1}. ${p.processId} — ${p.name} — ${p.status} — ${p.eventCount} eventos`)); else console.log('Nenhuma gravação pausada ou interrompida encontrada.'); await close(); return; }

  manager = new ProcessManager();
  if (option === '2') {
    if (!recoverable.length) { console.log('Nenhum processo disponível para retomada.'); await close(); return; }
    recoverable.forEach((p, i) => console.log(`${i + 1}. ${p.processId} — ${p.name} — ${p.status}`));
    const selected = recoverable[Number(await ask(rl, 'Escolha o número do processo: ')) - 1];
    if (!selected) { console.log('Escolha inválida.'); await close(); return; }
    manager.summary = selected; manager.dir = path.join(manager.root, selected.processId); await manager.openExisting(selected.processId);
  } else if (option === '1') {
    const name = clean(await ask(rl, 'Nome ou identificação do procedimento: '));
    if (!name) { console.log('O nome é obrigatório.'); await close(); return; }
    const description = clean(await ask(rl, 'Breve descrição (opcional): '));
    const initialNote = clean(await ask(rl, 'Observação inicial (opcional): '));
    await manager.create({ name, description, initialNote });
  } else { console.log('Opção inválida.'); await close(); return; }

  try {
    context = await launchBrowser(manager.summary.processId);
  } catch (error) {
    console.log(`\nNão foi possível abrir o navegador: ${error.message}`);
    await close();
    return;
  }
  const page = context.pages()[0] || await context.newPage();
  monitor = new BrowserMonitor(context, event => manager.record(event));
  await monitor.start();
  const controlFile = path.join(manager.dir, 'controle.json');
  controlTimer = setInterval(async () => {
    if (exiting || handlingExternalStop) return;
    try {
      const request = JSON.parse(await fs.readFile(controlFile, 'utf8'));
      await fs.unlink(controlFile).catch(() => {});
      handlingExternalStop = true;
      console.log(`\nSolicitação externa recebida: ${request.action === 'finalize' ? 'finalizar' : 'interromper'} a gravação.`);
      await monitor.stop();
      if (request.action === 'finalize') {
        const result = await manager.finalize();
        console.log(`Processo finalizado. Relatório: ${path.join(manager.dir, 'relatorio.html')} — ${result.eventCount} eventos.`);
      } else {
        await manager.interrupt();
        console.log('Processo interrompido e preservado para retomada.');
      }
      await close();
    } catch (error) {
      if (error.code !== 'ENOENT') console.log(`\nNão foi possível processar a solicitação externa: ${error.message}`);
    } finally { handlingExternalStop = false; }
  }, 1000);

  console.log(`\nGravação ${manager.summary.processId} iniciada.`);
  console.log('Esta janela é o CONTROLE da gravação. Se o Chrome ficar à frente, use Alt+Tab para voltar.');
  while (!exiting) {
    printRecordingMenu(manager.currentStatus());
    const command = clean(await ask(rl, '\nDigite o número da ação: '));
    if (command === '1') {
      if (manager.summary.status !== 'gravando') { console.log('A gravação já está pausada.'); continue; }
      const reason = clean(await ask(rl, 'Motivo da pausa (opcional): '));
      await manager.record({ type: 'segment_paused', timestamp: new Date().toISOString(), page: {}, note: reason || undefined });
      await monitor.pause(); await manager.pause(reason); console.log('Gravação pausada; eventos do intervalo serão descartados.');
    } else if (command === '2') {
      if (manager.summary.status === 'finalizado') { console.log('Processo finalizado não pode ser retomado.'); continue; }
      if (manager.summary.status === 'gravando') { console.log('A gravação já está ativa.'); continue; }
      const note = clean(await ask(rl, 'Observação da retomada (opcional): ')); await manager.resume(note); await monitor.resume(); console.log(`Novo segmento ${manager.currentStatus().currentSegment.id} iniciado.`);
    } else if (command === '3') printStatus(manager.currentStatus());
    else if (command === '4') printHelp();
    else if (command === '5') {
      const confirm = clean(await ask(rl, 'Digite 1 para finalizar definitivamente ou 2 para cancelar: '));
      if (confirm !== '1') { console.log('Finalização cancelada.'); continue; }
      await monitor.stop(); const result = await manager.finalize(); console.log(`Processo finalizado. Arquivos armazenados em: ${manager.dir}\nRelatório: ${path.join(manager.dir, 'relatorio.html')}\n${result.eventCount} eventos registrados.`); await close();
    } else console.log('Opção inválida. Digite um número de 1 a 5.');
  }
}

module.exports = { run };
