const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { sanitizeUrl, isSensitiveField, safeValue } = require('../src/security/filters');
const { ProcessManager } = require('../src/process/process-manager');

test('sanitiza query string e fragmento de URL', () => { assert.deepEqual(sanitizeUrl('https://gov.br/form?token=abc#x'), { url: 'https://gov.br/form', domain: 'gov.br' }); });
test('omite campos sensíveis e aceita somente valor seguro curto', () => { assert.equal(isSensitiveField({ name: 'senha', type: 'password' }), true); assert.equal(safeValue({ name: 'senha', type: 'password' }, 'abc'), undefined); assert.equal(safeValue({ name: 'cidade', type: 'text' }, 'João Pessoa'), 'João Pessoa'); });
test('cria segmentos e grava eventos incrementalmente', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'process-recorder-test-')); const manager = new ProcessManager(root); await manager.create({ name: 'Teste local' }); await manager.record({ type: 'click', timestamp: new Date().toISOString(), page: { url: 'http://local/form' } }); await manager.pause('teste'); await manager.resume('continuidade'); await manager.record({ type: 'navigation', timestamp: new Date().toISOString(), page: {} }); const result = await manager.finalize();
  assert.equal(result.status, 'finalizado'); assert.equal(result.segments.length, 2); const lines = (await fs.readFile(path.join(manager.dir, 'segmento-001.jsonl'), 'utf8')).trim().split('\n'); assert.equal(lines.length, 1); assert.match(await fs.readFile(path.join(manager.dir, 'relatorio.html'), 'utf8'), /Linha do tempo/);
});
