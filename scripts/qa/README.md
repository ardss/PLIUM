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

## Real isolated NSIS lifecycle

Run `npm run qa:installer` on Windows (PowerShell 7 and 7-Zip installed). The
builder uses the local Electron runtime and the same electron-builder NSIS
toolchain, but a new token-namespaced app/product/executable and the separate
QA harness payload. It produces x64 versions 1.0.0 and 1.0.1 in a dedicated
temporary build root. No production artifacts are repacked. The installers
are deliberately unsigned and avoid elevation, all-users install, app launch,
shortcuts and AppData deletion.

The runner checks both archive payloads and hashes, verifies fresh QA-only
registry/install/profile, runs silent current-user installation into the
explicit QA root, checks installed EXE/ASAR bytes, then runs the installed
QA binary with the same guarded isolated fixture profile. Actual upgrade,
rollback and uninstall are executed. On each installer step pre/post
synthetic profile SHA metadata must match, and after uninstall the QA
registration and installed executable must be gone. The final receipt
`installer-lifecycle.json` contains each step and the cold read hash. Large
temporary build outputs remain for inspection; no automatic deletion on
failure. Use `npm run qa:installer:build` to build without executing installers,
then run `pwsh -NoProfile -File scripts/qa/test-installer.ps1 -Root <printed-root>`
after inspecting both QA configurations. The scripts stop on first failure
and do not kill production or QA application instances.

This proves the real **QA-identity** NSIS lifecycle plus installed QA app
execution. It does not claim exact production executable/installer
install-time behavior, signed update-feed delivery, or native desktop UI
interaction. Production installer and daily installed instance remain intact.
