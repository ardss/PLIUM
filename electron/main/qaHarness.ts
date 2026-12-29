import { app, BrowserWindow, nativeImage, session } from 'electron'
import assert from 'node:assert/strict'
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'
import type { InvokeChannel } from '../../shared/ipc'

// Deliberately not the production entry point: the launcher starts this as a
// standalone Electron app. No production lifetime, single-instance callback,
// watcher, tray, shortcut, startup integration, updater or send listeners.
const root = process.env.PLIUM_QA_ROOT
const token = process.env.PLIUM_QA_TOKEN
const phase = process.env.PLIUM_QA_PHASE
if (!root || !token || !/^[0-9a-f]{32}$/.test(token) ||
  !['write', 'read', 'verify'].includes(phase ?? '') ||
  basename(root) !== 'PLIUM-QA-' + token ||
  realpathSync(dirname(root)).toLowerCase() !== realpathSync(tmpdir()).toLowerCase() ||
  lstatSync(root).isSymbolicLink() ||
  readFileSync(join(root, 'qa-marker.txt'), 'utf8') !== token) {
  throw new Error('QA isolation guard failed')
}
const profile = join(root, 'profile')
const sessionPath = join(root, 'session')
for (const p of [profile, sessionPath]) {
  if (existsSync(p)) {
    assert(!lstatSync(p).isSymbolicLink())
    assert.equal(realpathSync(p).toLowerCase(), p.toLowerCase())
  }
  mkdirSync(p, { recursive: true })
}
app.setName('PLIUM QA')
app.setPath('userData', profile)
app.setPath('sessionData', sessionPath)
app.disableHardwareAcceleration()
app.enableSandbox()
app.commandLine.appendSwitch('disable-background-networking')
app.commandLine.appendSwitch('disable-component-update')
const hash = (text: string) => createHash('sha256').update(text, 'utf8').digest('hex')
const text = ('PLIUM-QA:' + token + ':中文😀\n').repeat(12000)
const plain = 'QA-disposable:' + token
const fixture = join(root, 'fixture.txt')
const receipt = join(root, phase + '-receipt.json')
const entries: string[] = []
async function main(): Promise<void> {
  await app.whenReady()
  const { ensureDirs, PATHS } = await import('../store/paths')
  const { getStore, saveSettings, loadSettings } = await import('./state')
  const { registerIpc } = await import('./ipc')
  const { hasDirectDpapi } = await import('../store/winDpapi')
  assert.equal(PATHS.root(), profile)
  assert.equal(app.getPath('sessionData'), sessionPath)
  assert(hasDirectDpapi(), 'real native Windows DPAPI required')
  ensureDirs()
  // Prevent HTTP(s) and any external renderer navigation, even if future
  // preload changes add network access. Nothing listens on a TCP port.
  session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (_details, cb) => cb({ cancel: true }))
  session.defaultSession.setPermissionRequestHandler((_wc, _p, cb) => cb(false))
  const store = getStore()
  store.load() // not initState(): that would start the real clipboard watcher
  const allowed = new Set<InvokeChannel>(['state:load', 'item:add-data', 'item:get-full-text', 'item:set-pinned', 'item:set-meta'])
  const win = new BrowserWindow({ show: false, focusable: false, skipTaskbar: true, webPreferences: { preload: join(__dirname, 'preload.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false, backgroundThrottling: false } })
  registerIpc(allowed, (channel, event, args) => {
    assert.equal(event.sender.id, win.webContents.id, 'QA sender must be this hidden renderer')
    if (channel === 'item:add-data') {
      const data = args[0] as { kind?: string; text?: string; imageUrl?: string }
      assert(
        phase === 'write' && data && (
          (data.kind === 'text' && (data.text === text || data.text === plain)) ||
          (data.kind === 'image' && typeof data.imageUrl === 'string' &&
            /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(data.imageUrl) && data.imageUrl.length < 2000)
        ), 'QA accepts only synthetic fixtures'
      )
    }
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', e => e.preventDefault())
  await win.loadFile(join(__dirname, 'qa.html'))
  const js = <T>(code: string) => win.webContents.executeJavaScript(code) as Promise<T>
  const invoke = <T>(method: string, ...args: unknown[]) => js<T>('window.edge[' + JSON.stringify(method) + '](...'+JSON.stringify(args)+')')
  type Row = { id: string; data: { kind: string; imageId?: string; paths?: string[] }; pinned?: boolean; note?: string; hitCount?: number }
  const state = () => invoke<{ items: Row[]; settings: { updateMode: string; launchAtLogin: boolean; historyLimit: number } }>('loadState')
  assert.equal(await js('typeof window.edge.loadState'), 'function')
  entries.push('hidden Electron renderer + real sandboxed preload + production IPC')
  // Verify dangerous entry points are absent regardless of renderer behavior.
  await assert.rejects(invoke('copyText', plain), /No handler registered/i)
  await assert.rejects(invoke('copyItem', 'QA'), /No handler registered/i)
  await assert.rejects(invoke('pasteItem', 'QA'), /No handler registered/i)
  await assert.rejects(invoke('clearItems'), /No handler registered/i)
  await assert.rejects(invoke('deleteItem', 'QA'), /No handler registered/i)
  await assert.rejects(invoke('updateSettings', { launchAtLogin: true }), /No handler registered/i)
  await assert.rejects(invoke('setInteractive', true), /No handler registered/i)
  await assert.rejects(invoke('setPreviewMode', true), /No handler registered/i)
  await assert.rejects(invoke('checkForUpdatesManual'), /No handler registered/i)
  await assert.rejects(invoke('refreshLaunchAtLogin'), /No handler registered/i)
  await assert.rejects(invoke('addItemData', { kind: 'image', imageUrl: 'https://example.invalid/' }), /QA accepts only synthetic fixtures/)
  await assert.rejects(invoke('addItemData', { kind: 'files', paths: ['C:/QA-DENIED'] }), /QA accepts only synthetic fixtures/)
  entries.push('clipboard/network/startup IPC and nonfixture import denied')
  if (phase === 'write') {
    assert.equal((await state()).items.length, 0)
    saveSettings({ updateMode: 'off', launchAtLogin: false, historyLimit: 63 })
    const rows = await invoke<Row[]>('addItemData', { kind: 'text', text, isUrl: false })
    const id = rows.find(r => r.data.kind === 'text')!.id
    assert.equal(await invoke('getFullText', id), text)
    const dedup = await invoke<Row[]>('addItemData', { kind: 'text', text, isUrl: false })
    assert.equal(dedup.length, 1)
    assert.equal(dedup[0].id, id)
    await invoke('setPinned', id, true)
    await invoke('setItemMeta', id, { note: 'QA-PROTECTED' })
    await invoke('addItemData', { kind: 'text', text: plain, isUrl: false })
    // Synthetic fixture only: test real file history serialization without
    // asking Explorer for icons or an OS clipboard file-drop.
    writeFileSync(fixture, plain)
    assert(store.add({ kind: 'files', paths: [fixture] }, 63))
    const bitmap = nativeImage.createFromBitmap(Buffer.from([0, 0, 255, 255, 255, 255, 0, 255, 0, 255, 0, 255, 255, 0, 0, 255]), {width:2,height:2})
    const imageRows = await invoke<Row[]>('addItemData', { kind: 'image', imageUrl: bitmap.toDataURL() })
    assert.equal(imageRows.length, 4)
    assert(imageRows.some(r => r.data.kind === 'image'))
    assert(store.persistSync())
    entries.push('add text/image via production IPC; dedup; pin/note; file history; persisted real settings')
  } else {
    const s = await state()
    assert.equal(s.items.length, 4)
    assert.equal(s.settings.updateMode, 'off')
    assert.equal(s.settings.launchAtLogin, false)
    assert.equal(s.settings.historyLimit, 63)
    const pinned = s.items.find(r => r.pinned && r.note === 'QA-PROTECTED')!
    assert(pinned)
    assert.equal(await invoke('getFullText', pinned.id), text)
    const files = s.items.find(r => r.data.kind === 'files')!
    assert.deepEqual(files.data.paths, [fixture])
    assert.equal(readFileSync(fixture, 'utf8'), plain)
    const image = s.items.find(r => r.data.kind === 'image')!
    assert(image.data.imageId && store.imageToDataUrl(image.data.imageId, 'png')?.startsWith('data:image/png'))
    entries.push('new process cold read via real preload: full text, pin/note, image, file and settings')
    // Exercise the production store's bulk clear guard. The real clipboard-
    // clearing IPC is intentionally not registered in this isolated runner.
    if (phase === 'read') {
      store.clearUnpinned()
      const retained = (await state()).items
      assert.equal(retained.length, 1)
      assert.equal(retained[0].id, pinned.id)
      assert(store.persistSync())
      entries.push('real store bulk clear preserves protected item')
    }
  }
  const raw = readFileSync(PATHS.indexFile(), 'utf8')
  const envelope = JSON.parse(raw)
  assert.equal(envelope.v, 3)
  assert.equal(envelope.crypto, 'win-dpapi-v1')
  assert(!raw.includes('PLIUM-QA:'))
  const payload = readFileSync(join(PATHS.payloadsDir(), store.list().find(r => r.pinned)!.id + '.txt'), 'utf8')
  assert(payload.startsWith('PLIUM-WIN-DPAPI-TEXT-V1:'))
  assert(!payload.includes('PLIUM-QA:'))
  entries.push('encrypted DPAPI v3 index and encrypted long-text sidecar')
  writeFileSync(receipt, JSON.stringify({ ok:true, phase, appVersion:app.getVersion(), entries, profile, length:text.length, sha256:hash(text), settings:loadSettings().updateMode }, null, 2))
  win.destroy()
  app.exit(0)
}
void main().catch(error => { console.error(error); try { writeFileSync(receipt, JSON.stringify({ok:false, phase, error:String(error), entries}, null,2)) } catch {} app.exit(1) })
