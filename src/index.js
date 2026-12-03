const { run } = require('./cli/interface');
run().catch(error => { console.error(`\nErro não tratado: ${error.message}`); process.exitCode = 1; });
