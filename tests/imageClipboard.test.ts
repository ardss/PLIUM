import { describe, it, expect, vi, beforeEach } from 'vitest'
import { registerIpc, writeImageToClipboard } from '../electron/main/ipc'
import { app, ipcMain, nativeImage, net, protocol } from 'electron'
import { getStore, getWatcher } from '../electron/main/state'
import * as clipboard from '../electron/clipboard/osClipboard'

vi.mock('../electron/clipboard/osClipboard', () => {
  let mockClipboardImage: any = null
  return {
    clear: vi.fn(),
    writeImage: vi.fn(async (img) => {
      mockClipboardImage = img
    }),
    readImage: vi.fn(async () => mockClipboardImage)
  }
})

vi.mock('electron', () => {
  return {
    net: { fetch: vi.fn() },
    nativeImage: {
      createFromPath: vi.fn((path: string) => {
        if (path.includes('valid.png')) {
          return {
            isEmpty: () => false,
            getSize: () => ({ width: 1920, height: 1080 })
          }
        }
        return {
          isEmpty: () => true,
          getSize: () => ({ width: 0, height: 0 })
        }
      }),
      createFromDataURL: vi.fn((url: string) => {
        if (url && url.startsWith('data:image/png;base64,')) {
          return {
            isEmpty: () => false,
            getSize: () => ({ width: 240, height: 135 })
          }
        }
        return {
          isEmpty: () => true,
          getSize: () => ({ width: 0, height: 0 })
        }
      })
    },
    app: {
      isPackaged: true, // IPC tests do not boot the unpackaged app profile
      getAppPath: () => 'C:\\mock\\app',
      getPath: () => 'C:\\mock\\userData',
      disableHardwareAcceleration: vi.fn(),
      enableSandbox: vi.fn(),
      requestSingleInstanceLock: vi.fn(() => true),
      setAppUserModelId: vi.fn(),
      commandLine: {
        appendSwitch: vi.fn()
      },
      on: vi.fn(),
      whenReady: vi.fn(() => new Promise(() => {})), // never resolves in isolated unit tests
      quit: vi.fn()
    },
    protocol: {
      registerSchemesAsPrivileged: vi.fn(),
      handle: vi.fn()
    },
    ipcMain: {
      on: vi.fn(),
      handle: vi.fn()
    },
    BrowserWindow: {
      fromWebContents: vi.fn()
    },
    powerMonitor: {
      on: vi.fn(),
      removeAllListeners: vi.fn()
    }
  }
})

vi.mock('node:fs', () => ({
  existsSync: vi.fn((p: string) => {
    return p.includes('valid.png')
  }),
  readFileSync: vi.fn(),
  writeFileSync: vi.fn(),
  statSync: vi.fn(),
  mkdirSync: vi.fn()
}))

vi.mock('../electron/main/powershell', () => ({
  psHost: {
    run: vi.fn()
  }
}))

vi.mock('../electron/main/state', () => ({
  getStore: vi.fn(),
  loadSettings: vi.fn(() => ({ historyLimit: 250, incognito: false })),
  getWatcher: vi.fn(),
  pushState: {
    items: vi.fn(),
    togglePanel: vi.fn()
  }
}))

vi.mock('../electron/store/settings', () => ({
  loadSettings: vi.fn(() => ({ historyLimit: 250, incognito: false }))
}))

describe('writeImageToClipboard (#44)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('writes pure in-memory nativeImage to clipboard when image path exists on disk', async () => {
    const validPath = 'C:\\mock\\images\\valid.png'
    await writeImageToClipboard(validPath)

    expect(nativeImage.createFromPath).toHaveBeenCalledWith(validPath)
    expect(clipboard.clear).toHaveBeenCalledTimes(1)
    expect(clipboard.writeImage).toHaveBeenCalledTimes(1)
  })

  it('aborts with false and never degrades to a low-res preview when the image file is missing', async () => {
    const missingPath = 'C:\\mock\\images\\missing.png'
    const result = await writeImageToClipboard(missingPath)

    // Fix contract: silent quality degradation is worse than explicit failure.
    expect(result).toBe(false)
    expect(nativeImage.createFromDataURL).not.toHaveBeenCalled()
    expect(clipboard.clear).not.toHaveBeenCalled()
    expect(clipboard.writeImage).not.toHaveBeenCalled()
  })

  it('reports success explicitly when the full-resolution bitmap was written', async () => {
    const validPath = 'C:\\mock\\images\\valid.png'
    const result = await writeImageToClipboard(validPath)
    expect(result).toBe(true)
  })

  it('does not throw or corrupt clipboard when image is null/empty', async () => {
    await writeImageToClipboard(null)
    expect(clipboard.writeImage).not.toHaveBeenCalled()
  })
})

describe('main process startup ownership (mocked Electron)', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
  })

  it('quits a secondary process without registering any startup or shutdown work', async () => {
    vi.mocked(app.requestSingleInstanceLock).mockReturnValueOnce(false)
    await import('../electron/main/index')
    expect(app.quit).toHaveBeenCalledOnce()
    expect(app.whenReady).not.toHaveBeenCalled()
    expect(app.on).not.toHaveBeenCalled()
    expect(protocol.registerSchemesAsPrivileged).not.toHaveBeenCalled()
    expect(getStore).not.toHaveBeenCalled()
  })

  it('does not touch the store if the owner exits before the startup callback', async () => {
    await import('../electron/main/index')
    const beforeQuit = vi.mocked(app.on).mock.calls.find(([event]) => event === 'before-quit')?.[1]
    expect(beforeQuit).toBeTypeOf('function')
    Reflect.apply(beforeQuit!, app, [])
    expect(getStore).not.toHaveBeenCalled()
    expect(getWatcher).not.toHaveBeenCalled()
  })
})

it('does not log URLs or error details when a dropped image cannot be fetched', async () => {
  const source = 'https://example.invalid/test.png?private=fixture'
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    vi.mocked(net.fetch).mockRejectedValueOnce(new Error('fetch failed: ' + source))
    vi.mocked(getStore).mockReturnValue({ add: vi.fn(), toDto: vi.fn(() => []) } as unknown as ReturnType<typeof getStore>)
    registerIpc()
    const handler = vi.mocked(ipcMain.handle).mock.calls.find(([channel]) => channel === 'item:add-data')?.[1]
    expect(handler).toBeTypeOf('function')
    await Reflect.apply(handler!, ipcMain, [null, { kind: 'image', imageUrl: source }])
    expect(net.fetch).toHaveBeenCalledWith(source, { signal: expect.any(AbortSignal) })
    expect(error.mock.calls).toEqual([['[IPC] Failed to process dropped image']])
  } finally {
    error.mockRestore()
  }
})
