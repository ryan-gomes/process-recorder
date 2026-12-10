const readline = require('node:readline');
const path = require('node:path');
const fs = require('node:fs/promises');
const { ProcessManager, listRecoverable } = require('../process/process-manager');
const { ChromeConnection } = require('../browser/chrome-connection');
const { McpBrowserMonitor } = require('../browser/mcp-browser-monitor');

const ask = (rl, question) => new Promise((resolve) => rl.question(question, (answer) => resolve(answer.trim())));
const clean = (value) => value.replace(/\s+/g, ' ').trim();

function printHelp() {
  console.log('\nAJUDA\n1 - Pausar: interrompe a captura e descarta eventos do intervalo.\n2 - Retomar: cria um novo segmento.\n3 - Status: mostra o estado atual.\n4 - Ajuda: mostra esta explicação.\n5 - Finalizar: encerra definitivamente e gera o relatório.\n');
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

function printPages(pages) {
  console.log('\nABAS DISPONÍVEIS');
  if (!pages.length) {
    console.log('Nenhuma aba web foi retornada pelo Chrome DevTools MCP.');
    return;
  }
  pages.forEach((page, index) => console.log(`${index + 1} - ${page.title} — ${page.url}`));
}

async function choosePage(rl, connection) {
  const pages = await connection.listPages();
  printPages(pages);
  if (!pages.length) throw new Error('Nenhuma aba disponível no perfil padrão selecionado pelo Chrome.');
  const selected = pages[Number(await ask(rl, '\nDigite o número da aba que será acompanhada: ')) - 1];
  if (!selected) throw new Error('Escolha de aba inválida.');
  const page = await connection.selectPage(selected);
  console.log(`Aba selecionada: ${page.title} — ${page.url}`);
  return page;
}

async function run() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  let manager;
  let connection;
  let monitor;
  let exiting = false;
  let controlTimer;
  let handlingExternalStop = false;

  const close = async (interrupted = false) => {
    if (exiting) return;
    exiting = true;
    try {
      if (controlTimer) clearInterval(controlTimer);
      if (monitor) await monitor.stop();
      if (interrupted && manager) await manager.interrupt();
      if (connection) await connection.close();
    } finally {
      rl.close();
    }
  };

  process.once('SIGINT', async () => {
    console.log('\nEncerramento solicitado. O processo será preservado como interrompido.');
    await close(true);
    process.exit(0);
  });

  console.log('\n========================================\n        PROCESS RECORDER\n========================================\n');
  console.log('A aplicação usará o Chrome habitual mediante autorização manual.');
  console.log('Nenhuma segunda instância será iniciada e o navegador não será fechado pela aplicação.');

  const recoverable = await listRecoverable();
  if (recoverable.length) console.log(`Há ${recoverable.length} processo(s) pausado(s) ou interrompido(s) disponível(is) para retomada.`);
  console.log('1 - Iniciar nova gravação\n2 - Retomar gravação existente\n3 - Consultar gravações disponíveis\n4 - Ajuda');
  const option = clean(await ask(rl, '\nDigite o número da opção: '));
  if (option === '4') { printHelp(); await close(); return; }
  if (option === '3') {
    if (recoverable.length) recoverable.forEach((p, i) => console.log(`${i + 1}. ${p.processId} — ${p.name} — ${p.status} — ${p.eventCount} eventos`));
    else console.log('Nenhuma gravação pausada ou interrompida encontrada.');
    await close();
    return;
  }
  if (!['1', '2'].includes(option)) { console.log('Opção inválida.'); await close(); return; }

  try {
    connection = new ChromeConnection();
    console.log('\nConectando ao Chrome habitual pelo Chrome DevTools MCP...');
    await connection.connect();
    console.log('Conexão estabelecida. Se o Chrome solicitar autorização, confirme-a manualmente.');
    await choosePage(rl, connection);

    manager = new ProcessManager();
    if (option === '2') {
      if (!recoverable.length) { console.log('Nenhum processo disponível para retomada.'); await close(); return; }
      recoverable.forEach((p, i) => console.log(`${i + 1}. ${p.processId} — ${p.name} — ${p.status}`));
      const selected = recoverable[Number(await ask(rl, 'Escolha o número do processo: ')) - 1];
      if (!selected) { console.log('Escolha inválida.'); await close(); return; }
      manager.summary = selected;
      manager.dir = path.join(manager.root, selected.processId);
      await manager.openExisting(selected.processId);
    } else {
      const name = clean(await ask(rl, 'Nome ou identificação do procedimento: '));
      if (!name) { console.log('O nome é obrigatório.'); await close(); return; }
      const description = clean(await ask(rl, 'Breve descrição (opcional): '));
      const initialNote = clean(await ask(rl, 'Observação inicial (opcional): '));
      await manager.create({ name, description, initialNote });
    }

    monitor = new McpBrowserMonitor(connection, (event) => manager.record(event), {
      onConnectionLost: async (error) => {
        if (exiting) return;
        console.log(`\nConexão MCP perdida: ${error.message}`);
        console.log('O processo será preservado como interrompido. Não será selecionada outra aba automaticamente.');
        await close(true);
      },
      onCaptureError: async (error) => {
        console.log(`\nCaptura temporariamente indisponível: ${error.message}`);
        console.log('A conexão MCP continua ativa; a captura será tentada novamente na próxima consulta.');
      }
    });
    await monitor.start();
  } catch (error) {
    console.log(`\nNão foi possível iniciar o acompanhamento: ${error.message}`);
    await close();
    return;
  }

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
        await close();
      } else {
        await manager.interrupt();
        console.log('Processo interrompido e preservado para retomada.');
        await close();
      }
    } catch (error) {
      if (error.code !== 'ENOENT') console.log(`\nNão foi possível processar a solicitação externa: ${error.message}`);
    } finally {
      handlingExternalStop = false;
    }
  }, 1000);

  console.log(`\nGravação ${manager.summary.processId} iniciada.`);
  console.log('A aba selecionada será acompanhada por navegação, título e interações seguras nesta etapa.');
  while (!exiting) {
    printRecordingMenu(manager.currentStatus());
    const command = clean(await ask(rl, '\nDigite o número da ação: '));
    if (command === '1') {
      if (manager.summary.status !== 'gravando') { console.log('A gravação já está pausada.'); continue; }
      const reason = clean(await ask(rl, 'Motivo da pausa (opcional): '));
      await monitor.pause();
      await manager.record({ type: 'segment_paused', timestamp: new Date().toISOString(), page: {}, note: reason || undefined });
      await manager.pause(reason);
      console.log('Gravação pausada; eventos do intervalo serão descartados.');
    } else if (command === '2') {
      if (manager.summary.status === 'finalizado') { console.log('Processo finalizado não pode ser retomado.'); continue; }
      if (manager.summary.status === 'gravando') { console.log('A gravação já está ativa.'); continue; }
      const note = clean(await ask(rl, 'Observação da retomada (opcional): '));
      await manager.resume(note);
      try {
        await monitor.resume();
        console.log(`Novo segmento ${manager.currentStatus().currentSegment.id} iniciado.`);
      } catch (error) {
        await manager.interrupt();
        console.log(`Não foi possível retomar o acompanhamento: ${error.message}`);
      }
    } else if (command === '3') printStatus(manager.currentStatus());
    else if (command === '4') printHelp();
    else if (command === '5') {
      const confirm = clean(await ask(rl, 'Digite 1 para finalizar definitivamente ou 2 para cancelar: '));
      if (confirm !== '1') { console.log('Finalização cancelada.'); continue; }
      await monitor.stop();
      const result = await manager.finalize();
      console.log(`Processo finalizado. Arquivos armazenados em: ${manager.dir}\nRelatório: ${path.join(manager.dir, 'relatorio.html')}\n${result.eventCount} eventos registrados.`);
      await close();
    } else console.log('Opção inválida. Digite um número de 1 a 5.');
  }
}

module.exports = { run, choosePage };
