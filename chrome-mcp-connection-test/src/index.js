const readline = require('node:readline');
const { ChromeMcpClient } = require('./mcp-client');

function printPages(pages) {
  if (pages.length === 0) {
    console.log('Nenhuma aba web foi retornada pelo servidor MCP.');
    return;
  }
  pages.forEach((page, index) => {
    console.log(`${index + 1}. ${page.title} — ${page.url}`);
  });
}

function ask(rl, question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

async function waitForPages(client, attempts = 10) {
  let pages = [];
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    pages = await client.listPages();
    if (pages.length > 0) return pages;
    if (attempt < attempts - 1) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  return pages;
}

async function run() {
  console.log('Chrome MCP Connection Test');
  console.log('A PoC usará somente o servidor oficial Chrome DevTools MCP por stdio.');
  console.log('Não inicia outra instância, não usa porta fixa e não chama navegação, clique ou preenchimento.');
  console.log('\nIniciando o servidor MCP local...');
  console.log('Se o Chrome mostrar uma autorização, aprove manualmente. A PoC aguardará a resposta.');

  const client = new ChromeMcpClient();
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  let timer;
  try {
    await client.connect();
    console.log('Conexão MCP estabelecida. Aguardando abas web por até 10 segundos...');
    let pages = await waitForPages(client);
    console.log('\nAbas disponíveis:');
    printPages(pages);
    if (!pages.length) {
      console.log('O servidor respondeu, mas não retornou abas web nesse perfil.');
      console.log('Confirme que uma aba comum (http:// ou https://) está aberta no perfil padrão do Chrome.');
      console.log('O autoConnect usa o perfil padrão determinado pelo Chrome; esta PoC não troca de perfil.');
      return;
    }

    const answer = await ask(rl, '\nDigite o número da aba para observar (ou S para sair): ');
    if (answer.trim().toLowerCase() === 's') return;
    const index = Number(answer) - 1;
    if (!Number.isInteger(index) || !pages[index]) {
      console.log('Seleção inválida. Nenhuma aba foi selecionada.');
      return;
    }

    await client.selectPage(pages[index].id);
    let current = pages[index];
    console.log(`\nObservando: ${current.title} — ${current.url}`);
    console.log('Navegue manualmente nessa aba. Digite S e pressione Enter para desconectar.');

    timer = setInterval(async () => {
      try {
        const updated = (await client.listPages()).find((page) => page.id === current.id);
        if (!updated) {
          console.log('A aba selecionada foi fechada ou deixou de estar disponível.');
          clearInterval(timer);
          return;
        }
        if (updated.title !== current.title || updated.url !== current.url) {
          current = updated;
          console.log(`[${new Date().toLocaleTimeString()}] navegação — ${current.title} — ${current.url}`);
        }
      } catch (error) {
        console.log(`Observação interrompida: ${error.message}`);
        clearInterval(timer);
      }
    }, 1000);

    while (true) {
      const command = await ask(rl, '> ');
      if (command.trim().toLowerCase() === 's') break;
    }
  } catch (error) {
    console.error(`\nNão foi possível usar o MCP: ${error.message}`);
    console.error('Nenhuma porta alternativa foi tentada e nenhuma instância do Chrome foi criada.');
  } finally {
    if (timer) clearInterval(timer);
    rl.close();
    try { await client.close(); } catch (error) {
      console.error(`A conexão MCP não pôde ser encerrada completamente: ${error.message}`);
    }
    console.log('\nPoC encerrada. O Chrome não foi fechado pela aplicação.');
  }
}

run().catch((error) => {
  console.error(`Falha inesperada: ${error.message}`);
  process.exitCode = 1;
});
