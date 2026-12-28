import { mkdtempSync, existsSync, rmSync, writeFileSync, readFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it, expect, vi } from 'vitest'
import { configureDevelopmentProfile } from '../electron/main/developmentProfile'

describe('development profile', () => {
  it('leaves the packaged runtime and its defaults unchanged', () => {
    const app = { isPackaged: true, getPath: vi.fn(), setPath: vi.fn() }
    configureDevelopmentProfile(app)
    expect(app.getPath).not.toHaveBeenCalled()
    expect(app.setPath).not.toHaveBeenCalled()
  })

  it('uses its own persistent profile without touching installed history', () => {
    const root = mkdtempSync(join(tmpdir(), 'plium-isolation-'))
    try {
      const installed = join(root, 'plium')
      mkdirSync(installed)
      const history = join(installed, 'items.json')
      writeFileSync(history, 'installed fixture')
      const app = { isPackaged: false, getPath: vi.fn(() => root), setPath: vi.fn() }
      configureDevelopmentProfile(app)
      configureDevelopmentProfile(app)
      const dev = join(root, 'PLIUM Development')
      expect(app.getPath).toHaveBeenCalledWith('appData')
      expect(app.setPath.mock.calls).toEqual([
        ['userData', dev], ['sessionData', join(dev, 'session')],
        ['userData', dev], ['sessionData', join(dev, 'session')]
      ])
      expect(existsSync(join(dev, 'session'))).toBe(true)
      expect(existsSync(join(dev, 'items.json'))).toBe(false)
      expect(readFileSync(history, 'utf8')).toBe('installed fixture')
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
