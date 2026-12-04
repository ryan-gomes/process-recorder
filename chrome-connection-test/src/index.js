const { run } = require('./cli/interface');

run().catch((error) => {
  console.error(`Falha inesperada no diagnóstico: ${error.message}`);
  process.exitCode = 1;
});
