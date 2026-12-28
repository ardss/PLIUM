import { runtime } from './config'
import { loadSettings, pushState } from './state'

let _lastHotkeyToggleTime = 0

export function registerGlobalHotkey(targetHotkey?: string): boolean {
  try {
    const { globalShortcut } = require('electron')
    globalShortcut.unregisterAll()
    const settings = loadSettings()
    const hotkey = targetHotkey || settings.toggleHotkey || 'Alt+C'

    const success = globalShortcut.register(hotkey, () => {
      if (runtime.quitting) return
      const now = Date.now()
      if (now - _lastHotkeyToggleTime < 500) return
      _lastHotkeyToggleTime = now
      pushState.togglePanel()
    })

    if (!success && hotkey !== 'Alt+C') {
      console.warn(`[Main] Failed to register global shortcut ${hotkey}, falling back to Alt+C`)
      globalShortcut.register('Alt+C', () => {
        if (runtime.quitting) return
        const now = Date.now()
        if (now - _lastHotkeyToggleTime < 500) return
        _lastHotkeyToggleTime = now
        pushState.togglePanel()
      })
      return false
    }
    return success
  } catch (err) {
    console.error('[Main] Failed to register global shortcut:', err)
    return false
  }
}
