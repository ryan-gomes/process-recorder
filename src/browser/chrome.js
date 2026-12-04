const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');

function configuredProfilePath() {
  return path.resolve(process.env.PROCESS_RECORDER_PROFILE_PATH || path.join(process.env.LOCALAPPDATA || os.homedir(), 'ProcessRecorder', 'ChromeProfile'));
}

async function launchBrowser(processId, options = {}) {
  const userDataDir = path.resolve(options.profilePath || configuredProfilePath());
  await fs.mkdir(userDataDir, { recursive: true });
  const launchOptions = {
    headless: false,
    viewport: null,
    args: ['--start-maximized', '--window-size=1920,1080', '--no-first-run', '--no-default-browser-check']
  };
  try {
    return await chromium.launchPersistentContext(userDataDir, { ...launchOptions, channel: 'chrome' });
  } catch (error) {
    if (/profile|user data|lock|already|process/i.test(error.message)) {
      throw new Error(`Não foi possível abrir o perfil configurado em ${userDataDir}. Feche somente a instância do Process Recorder, se já estiver aberta. O Chrome pessoal pode continuar aberto. Detalhe: ${error.message}`);
    }
    return chromium.launchPersistentContext(userDataDir, launchOptions);
  }
}

module.exports = { launchBrowser, configuredProfilePath };
