const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

async function launchIsolatedBrowser(processId) {
  const profile = path.join(os.tmpdir(), 'process-recorder', processId);
  await fs.mkdir(profile, { recursive: true });
  const options = { headless: false, args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] };
  try { return await chromium.launchPersistentContext(profile, { ...options, channel: 'chrome' }); }
  catch { return chromium.launchPersistentContext(profile, options); }
}
module.exports = { launchIsolatedBrowser };
