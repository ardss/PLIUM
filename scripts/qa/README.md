# Same-account unattended QA (Windows)

Run from the existing checkout with dependencies installed:

    npm run qa:isolated

No separate Windows login, administrator right, mouse, desktop focus or remote
desktop is required. A random `PLIUM-QA-<token>` directory under the actual OS
temporary directory contains a token marker, separate Chromium/session and
history/settings profiles, bundles, and two JSON receipts. The runner opens a
hidden, nonfocusable Electron renderer with the real sandboxed preload and a
strict allowlist of production IPC handlers; it does not run the production
application entry or request its instance lock. The temporary application has
a distinct app name. There is no network server/CDP listener. HTTP and WS
renderer requests and external navigation are denied.

The real ItemStore, real native user-scoped Windows DPAPI, real production
configuration serialization and allowed IPC/preload interfaces are exercised.
All fixtures are generated; only the temporary file fixture is read. The
production OS clipboard, global shortcut, tray, login-item, fullscreen monitor,
clipboard watcher, external drag and update lifecycle are not started. The
QA-only build substitutes a deny-only PowerShell adapter and rejects
nonfixture imports. Unsafe IPC handlers are absent, including those that
can write the clipboard, delete it, change startup and launch update checks.
No arbitrary commands or external paths enter through the QA IPC. Production
registration with no allowlist keeps its previous behavior.

Write process: deduplicate long text, pin/note, add synthetic image through
production IPC, save file history and normalized settings, persist encrypted
index and text payload. Cold-read process: recover all four cards via
preload/IPC, verify long text and file bytes plus image content/settings,
then exercise the real store bulk-clear protection. Both processes verify
v3 DPAPI index and encrypted sidecars. Exit nonzero on a failing assertion;
the runner leaves synthetic receipts available for inspection.

This is a source-built QA harness, not a claim of acceptance of the frozen
production NSIS installer or the entire React shelf UI. Real Windows OLE
file/image drag, actual system clipboard, global hotkey/tray and physical
screen edge interactions remain excluded. Do not run the production installer
with /S as the active user: same-user registry and process-close behavior can
affect the daily installation, even with a different /D path.
