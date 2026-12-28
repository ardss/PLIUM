export function applyStartupHistoryPolicy(store: { clearUnpinned(): void }, settings: { clearUnpinnedOnRestart?: boolean }): void {
  if (settings.clearUnpinnedOnRestart === true) store.clearUnpinned()
}
