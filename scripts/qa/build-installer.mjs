import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, realpathSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const repo = realpathSync(join(dirname(fileURLToPath(import.meta.url)), '../..'))
const require = createRequire(join(repo, 'package.json'))
const { build, Platform } = require('electron-builder')
const { Arch } = require('builder-util')
const { version: electronVersion } = require('electron/package.json')

const output = execFileSync(process.execPath, [join(repo, 'scripts/qa/run.mjs'), '--build-only'], { encoding: 'utf8', windowsHide: true })
const root = output.match(/^QA directory: (.+)$/m)?.[1].trim()
assert(root && dirname(root).toLowerCase() === realpathSync(tmpdir()).toLowerCase())
const token = readFileSync(join(root, 'qa-marker.txt'), 'utf8')
assert(/^[0-9a-f]{32}$/.test(token) && basename(root) === 'PLIUM-QA-' + token)
const name = basename(root)
console.log('QA installer root:', root)
const artifacts = []
for (const version of ['1.0.0', '1.0.1']) {
  const project = join(root, 'build-' + version), out = join(root, 'dist-' + version)
  mkdirSync(project)
  for (const file of ['main.cjs', 'preload.cjs', 'qa.html']) copyFileSync(join(root, file), join(project, file))
  writeFileSync(join(project, 'package.json'), JSON.stringify({ name: name.toLowerCase(), productName: name, version, main: 'main.cjs', description: 'Isolated PLIUM QA only', author: 'PLIUM QA', private: true }))
  // Completely independent project/AppId/exe/NSIS registry identity. No
  // production app files, resource path, update configuration or custom NSIS
  // macros. The test application itself is the isolated harness.
  const config = {
    appId: 'com.ardss.plium.qa.' + token, productName: name, executableName: name,
    electronVersion, electronDist: join(repo, 'node_modules', 'electron', 'dist'),
    npmRebuild: false, buildDependenciesFromSource: false, compression: 'store',
    directories: { output: out },
    files: ['main.cjs', 'preload.cjs', 'qa.html', 'package.json'],
    win: { target: 'nsis', signAndEditExecutable: false },
    nsis: { oneClick: true, perMachine: false, allowElevation: false, runAfterFinish: false,
      createDesktopShortcut: false, createStartMenuShortcut: false, deleteAppDataOnUninstall: false,
      artifactName: name + '-' + version + '.exe' }
  }
  writeFileSync(join(root, 'config-' + version + '.json'), JSON.stringify(config, null, 2))
  process.env.CSC_IDENTITY_AUTO_DISCOVERY = 'false'
  await build({ projectDir: project, config, targets: Platform.WINDOWS.createTarget('nsis', Arch.x64), publish: 'never' })
  artifacts.push({ version, installer: join(out, name + '-' + version + '.exe'), unpacked: join(out,'win-unpacked'), appId: config.appId })
}
writeFileSync(join(root, 'installer-build.json'), JSON.stringify({ root, token, name, artifacts }, null, 2))
console.log('QA installer artifacts built (not installed):', join(root, 'installer-build.json'))
if (process.argv.includes('--run')) {
  execFileSync('pwsh.exe', ['-NoProfile', '-File', join(repo, 'scripts/qa/test-installer.ps1'), '-Root', root],
    { stdio: 'inherit', windowsHide: true, cwd: repo })
}
