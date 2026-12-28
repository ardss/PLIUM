# PLIUM · Privacy and local data

**Updated 2026-12-28**

PLIUM is a local Windows clipboard shelf derived from Edge-Drop. Clipboard text, URLs, files, images and screenshots can contain sensitive information. Only use PLIUM on devices where you are comfortable retaining clipboard history locally.

## Local data

PLIUM stores settings, clipboard history, pinned items and notes within its own user profile (typically `%APPDATA%\plium`). History and long-text payloads are encrypted with Windows DPAPI, which binds the ciphertext to your Windows user account. Image and native drag staging may use local temporary files. Core clipboard use does not require an account, cloud synchronization or a PLIUM analytics service.

## Network activity

Normal local clipboard capture and history do not require a network request. The following features can make network requests:

1. **Update checks.** PLIUM checks its official GitHub Releases feed automatically unless you turn off background checks. You can always explicitly check manually:

   `https://github.com/ardss/PLIUM/releases`

   That request carries no clipboard content, no history, no account identifier, no telemetry and no device fingerprint — only the HTTPS request itself, which GitHub sees like any other download of a public file. If a newer version exists and your mode allows it, PLIUM downloads the installer from `https://github.com/ardss/PLIUM/releases`.

2. **Web images you explicitly drag into PLIUM.** If PLIUM cannot decode the dropped image locally and the supplied image address uses HTTP or HTTPS, PLIUM requests that URL to import the image. The image host or a redirect destination can see the requested URL and ordinary connection information, such as your IP address. The request fetches that one image; it is not a clipboard-history or local-file upload. Avoid dragging private or signed image URLs if you do not want the host to receive the request.

3. **Links you open.** Opening an external link from the app hands the URL to your default browser, which then makes its own request.

### What your update setting changes

| Mode | Check the feed | Download an update | Install |
|---|---|---|---|
| Automatic (default) | Yes, at startup | Yes, in the background | On PLIUM exit, or when you click "restart to install" |
| Notify me | Yes, at startup | Only after you click Download | Only when you click "restart to install" |
| Off | Only when you click Check for updates | Only when you click Download | Only when you click "restart to install" |

An update is installed while PLIUM is not running. PLIUM does not watch your keyboard or mouse to decide when to update, and it never restarts itself without an explicit action from you.

The update channel is PLIUM's own repository and nothing else. PLIUM does not connect to the upstream Edge-Drop release feed, and it will not install an upstream package over itself: a packaged build whose update feed points anywhere else disables updating rather than trusting it. The public Windows installer is unsigned; feed ownership and checksums do not establish an independent publisher signature. Verify the official release checksum before a manual install. The next candidate’s full installed update flow has not yet been accepted.

Turning updates off disables automatic PLIUM update checks and downloads; it does not disable explicit manual update actions, and it does not prevent requests made when you choose to import a web image or open a link. We do not claim Windows, Electron or other software on the device makes zero outbound requests.

## Removal and migration

Individual deletion and batch clear are available; batch clear requires explicit confirmation of the selected scope and protects pinned/noted history entries. Deleting history may not erase copies retained by other apps or Windows itself. Back up before reinstalling or uninstalling. The public release does not automatically migrate an original Edge-Drop encrypted profile; on-device migration requires explicit consent, backup and rollback verification.

## Contact

Report bugs via [PLIUM Issues](https://github.com/ardss/PLIUM/issues), without including actual clipboard contents, passwords, API keys or private screenshots. PLIUM is independent from [the upstream Edge-Drop project](https://github.com/Deepender25/Edge-Drop).
