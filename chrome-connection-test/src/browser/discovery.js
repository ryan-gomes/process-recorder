const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

function candidateChromePaths() {
  if (process.platform === 'win32') {
    const roots = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA]
      .filter(Boolean);
    return roots.map((root) => path.join(root, 'Google', 'Chrome', 'Application', 'chrome.exe'));
  }
  if (process.platform === 'darwin') return ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
  return ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
}

function findChrome() {
  return candidateChromePaths().find((file) => fs.existsSync(file)) || null;
}

function getChromeVersion(executable) {
  if (!executable) return null;
  try {
    const output = execFileSync(executable, ['--version'], { encoding: 'utf8', timeout: 3000, windowsHide: true });
    const match = output.match(/(\d+)(?:\.\d+){1,3}/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

function discoverEnvironment() {
  const chromePath = findChrome();
  const major = getChromeVersion(chromePath);
  const chrome144OrNewer = major ? Number(major) >= 144 : false;
  return {
    operatingSystem: `${os.platform()} ${os.release()} (${os.arch()})`,
    nodeVersion: process.version,
    chromeDetected: Boolean(chromePath),
    chromeVersionMajor: major,
    chrome144OrNewer,
    chromeExecutableDetected: Boolean(chromePath),
    supportedOfficialFlow: chrome144OrNewer,
    note: chrome144OrNewer
      ? 'O Chrome atende ao requisito de versão documentado para autoConnect, mas isso não prova uma API Node.js independente.'
      : 'Não foi possível confirmar Chrome 144 ou superior; o fluxo oficial autoConnect não pode ser considerado disponível.'
  };
}

module.exports = { discoverEnvironment };
