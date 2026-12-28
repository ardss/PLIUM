# Development baseline

Use a dedicated Git branch/worktree, Node 22 and the committed npm lockfile.
Run `npm ci`, `npm run typecheck`, `npm test` and `npm run build` from that
worktree. The Windows quality workflow also audits production dependencies
and runtime licenses. A source build is not a candidate installer.

The unpackaged app (`npm run dev` or local preview) uses
`%APPDATA%\PLIUM Development` for data and Chromium sessions. It does not
migrate or load the installed app's profile. Use non-sensitive sample
clipboard contents and close the installed PLIUM before an interactive run:
clipboard monitoring and the global shortcut are still Windows-wide. Do not
copy a real profile into a development or CI workspace.

Freeze a candidate commit separately. Follow RELEASE-POLICY.md and record
same-build Windows UI and data-preservation evidence before shipping; do
not use the dev profile, passing unit tests, or an older installer as proof.

## First Windows candidate and pilot

- Require the runtime and build-tool dependency gates before producing an
  installer. Reuse a single frozen source revision, record the installer
  SHA-256, and verify the same installer throughout. Never reuse output from
  the development source build as acceptance evidence.
- On an isolated Windows desktop, use a synthetic 1.0.1 profile with text,
  images and staged files. Confirm a known history survives cold start and
  same-package upgrade; test the download → exit → install path separately.
  Confirm tray/edge open, keyboard search, outward drag and paste across two
  applications. Record version, result and the first failed step, not data.
- For the first demo and pilot, compare the same three tasks with Win+V and
  PLIUM: retrieve one snippet, paste one image, move one file between apps.
  Record success, steps and repeat use over a week. Never collect clipboard
  contents, filenames from a real profile, or screenshots of personal data.
  No public pilot before the candidate meets the release gates.
