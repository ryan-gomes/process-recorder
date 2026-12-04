const readline = require('node:readline');
const { discoverEnvironment } = require('../browser/discovery');
const { diagnoseConnectionSupport } = require('../browser/connection');

function printEnvironment(environment) {
  console.log('\nIdentificação local (sem abrir o Chrome):');
  console.log(`- Sistema: ${environment.operatingSystem}`);
  console.log(`- Node.js: ${environment.nodeVersion}`);
  console.log(`- Chrome detectado: ${environment.chromeDetected ? 'sim' : 'não'}`);
  console.log(`- Chrome 144 ou superior confirmado: ${environment.chrome144OrNewer ? 'sim' : 'não'}`);
  console.log(`- ${environment.note}`);
}

function printConclusion(conclusion) {
  console.log('\nResultado da PoC: CONEXÃO NÃO COMPROVADA');
  console.log(`- ${conclusion.reason}`);
  console.log(`- ${conclusion.action}`);
  console.log(`- Referência: ${conclusion.source}`);
}

async function run() {
  console.log('Chrome Connection Test — diagnóstico seguro');
  console.log('Esta PoC não inicia, fecha ou modifica o Chrome habitual.');
  console.log('Ela não lê perfil, cookies, tokens, storages, páginas ou dados autenticados.');

  const environment = discoverEnvironment();
  printEnvironment(environment);
  printConclusion(diagnoseConnectionSupport(environment));

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log('\nPressione Enter para encerrar. Nenhum dado será salvo.');
  await new Promise((resolve) => rl.question('', resolve));
  rl.close();
}

module.exports = { run };
