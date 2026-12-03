const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const { EventLogger, atomicJsonWrite } = require('../reports/logger');
const { exportProcess } = require('../reports/exporter');

const now = () => new Date().toISOString();
const id = (prefix) => `${prefix}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

class ProcessManager {
  constructor(root = path.resolve(process.cwd(), 'dados', 'processos')) { this.root = root; this.summary = null; this.dir = null; this.logger = null; }
  async create({ name, description, initialNote }) {
    await fs.mkdir(this.root, { recursive: true });
    const stamp = new Date().toISOString().slice(0, 10).replaceAll('-', '');
    this.summary = { processId: `PROC-${stamp}-${crypto.randomInt(100, 999)}`, name, description, initialNote, status: 'gravando', startedAt: now(), finishedAt: null, eventCount: 0, segments: [] };
    this.dir = path.join(this.root, this.summary.processId); await fs.mkdir(this.dir, { recursive: true }); await this.openSegment();
    return this.summary;
  }
  async openExisting(processId) {
    this.dir = path.join(this.root, processId); this.summary = JSON.parse(await fs.readFile(path.join(this.dir, 'resumo.json'), 'utf8'));
    this.summary.status = 'pausado';
    await this.openSegment();
    return this.summary;
  }
  async openSegment() {
    const number = this.summary.segments.length + 1;
    const segment = { id: `SEG-${String(number).padStart(3, '0')}`, file: `segmento-${String(number).padStart(3, '0')}.jsonl`, status: 'gravando', startedAt: now(), endedAt: null, eventCount: 0 };
    this.summary.segments.push(segment); this.logger = new EventLogger(this.dir, segment.file); await this.logger.open(); await this.persist();
    return segment;
  }
  async record(event) {
    if (!this.logger || this.summary.status !== 'gravando') return;
    const segment = this.summary.segments.at(-1); const enriched = { processId: this.summary.processId, segmentId: segment.id, eventId: id('EVT'), ...event };
    await this.logger.append(enriched); segment.eventCount += 1; this.summary.eventCount += 1; segment.lastActivityAt = enriched.timestamp;
    if (this.summary.eventCount % 10 === 0) await this.persist();
  }
  async pause(reason) {
    if (!this.logger || this.summary.status !== 'gravando') return;
    await this.logger.close(); const segment = this.summary.segments.at(-1); segment.status = 'pausado'; segment.endedAt = now(); segment.pauseReason = reason || null;
    this.summary.status = 'pausado'; this.logger = null; await this.persist();
  }
  async resume(note) {
    if (this.summary.status === 'finalizado') throw new Error('Processo finalizado não pode ser retomado.');
    this.summary.resumeNote = note || null; this.summary.status = 'gravando'; await this.openSegment();
    await this.record({ type: 'segment_resumed', timestamp: now(), note: note || undefined, page: {} });
  }
  async finalize() {
    if (this.logger) { await this.logger.close(); const segment = this.summary.segments.at(-1); segment.status = 'finalizado'; segment.endedAt = now(); this.logger = null; }
    this.summary.status = 'finalizado'; this.summary.finishedAt = now(); await this.persist(); return exportProcess(this.dir, this.summary);
  }
  async interrupt() {
    if (this.summary && this.summary.status === 'gravando') { if (this.logger) await this.logger.close(); const segment = this.summary.segments.at(-1); segment.status = 'interrompido'; segment.endedAt = now(); this.summary.status = 'interrompido'; this.logger = null; await this.persist(); }
  }
  async persist() { await atomicJsonWrite(path.join(this.dir, 'resumo.json'), this.summary); }
  currentStatus() { return this.summary ? { ...this.summary, currentSegment: this.summary.segments.at(-1) } : null; }
}

async function listRecoverable(root = path.resolve(process.cwd(), 'dados', 'processos')) {
  try {
    const names = await fs.readdir(root, { withFileTypes: true }); const results = [];
    for (const entry of names) if (entry.isDirectory()) { try { const summary = JSON.parse(await fs.readFile(path.join(root, entry.name, 'resumo.json'), 'utf8')); if (['pausado', 'interrompido'].includes(summary.status)) results.push(summary); } catch {} }
    return results;
  } catch { return []; }
}

module.exports = { ProcessManager, listRecoverable };
