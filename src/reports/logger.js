const fs = require('node:fs/promises');
const path = require('node:path');

class EventLogger {
  constructor(segmentDir, fileName) {
    this.segmentDir = segmentDir;
    this.filePath = path.join(segmentDir, fileName);
    this.queue = Promise.resolve();
    this.count = 0;
  }

  async open() {
    await fs.mkdir(this.segmentDir, { recursive: true });
    await fs.appendFile(this.filePath, '');
  }

  append(event) {
    this.count += 1;
    this.queue = this.queue.then(() => fs.appendFile(this.filePath, `${JSON.stringify(event)}\n`, 'utf8'));
    return this.queue;
  }

  async close() { await this.queue; }
}

async function atomicJsonWrite(filePath, value) {
  const temp = `${filePath}.tmp`;
  await fs.writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  await fs.rename(temp, filePath);
}

module.exports = { EventLogger, atomicJsonWrite };
