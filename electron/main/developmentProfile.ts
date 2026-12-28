import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Keep unpackaged runs away from the installed product's history, settings,
 * Chromium session and single-instance lock. Call before Electron is ready
 * and before requesting the lock. Packaged builds retain their existing paths.
 */
export function configureDevelopmentProfile(
  app: Pick<Electron.App, 'isPackaged' | 'getPath' | 'setPath'>
): void {
  if (app.isPackaged) return

  const profile = join(app.getPath('appData'), 'PLIUM Development')
  const session = join(profile, 'session')
  mkdirSync(session, { recursive: true })
  app.setPath('userData', profile)
  app.setPath('sessionData', session)
}
