'use strict';
// Windows: dist-app/CyberStudiosHQ-Setup-<v>.exe + portable zip. On a Mac (GitHub Actions): Apple Silicon + Intel dmgs.
// Run `npm run package:win` (it builds the page first).
const path = require('node:path');
const builder = require('electron-builder');
builder.build({
  projectDir: path.join(__dirname, '..'),
  ...(process.platform === 'darwin' ? { mac: ['dmg:arm64', 'dmg:x64'] } : { win: ['nsis:x64', 'zip:x64'] }),
  publish: 'never',
  config: {
    appId: 'com.cyberstudios.hq', productName: 'CyberStudios HQ', executableName: 'CyberStudiosHQ', copyright: 'CyberStudios',
    directories: { output: 'dist-app' }, asar: true, npmRebuild: false,
    files: ['electron/**', 'dist/**', 'build/icon.png', 'package.json'],
    win: { icon: 'build/icon.ico', requestedExecutionLevel: 'asInvoker', artifactName: 'CyberStudiosHQ-${version}-Windows-${arch}.${ext}' },
    nsis: { oneClick: true, perMachine: false, allowElevation: false, artifactName: 'CyberStudiosHQ-Setup-${version}.${ext}', shortcutName: 'CyberStudios HQ', uninstallDisplayName: 'CyberStudios HQ' },
    mac: { icon: 'build/icon.png', category: 'public.app-category.productivity', artifactName: 'CyberStudiosHQ-${version}-mac-${arch}.${ext}', identity: null, hardenedRuntime: false },
    dmg: { title: 'CyberStudios HQ ${version}' },
  },
}).then(files => console.log('Built:\n' + files.join('\n'))).catch(error => { console.error(error); process.exitCode = 1; });
