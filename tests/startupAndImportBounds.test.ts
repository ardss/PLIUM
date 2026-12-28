import { describe, expect, it, vi } from 'vitest'
import { applyStartupHistoryPolicy } from '../electron/main/startupHistory'
import { fetchImageBytes } from '../electron/main/boundedImage'

describe('startup and image import safeguards', () => {
  it('preserves history unless cleanup is explicitly enabled', () => {
    const items = ['synthetic history']
    const store = { clearUnpinned: () => items.splice(0) }
    applyStartupHistoryPolicy(store, {})
    applyStartupHistoryPolicy(store, { clearUnpinnedOnRestart: false })
    expect(items).toEqual(['synthetic history'])
    applyStartupHistoryPolicy(store, { clearUnpinnedOnRestart: true })
    expect(items).toEqual([])
  })

  it('caps real streamed bytes even with no Content-Length', async () => {
    expect(await fetchImageBytes(async () => new Response(new Uint8Array([1, 2])), 2)).toEqual(Buffer.from([1, 2]))
    expect(await fetchImageBytes(async () => new Response(new Uint8Array([1, 2, 3])), 2)).toBeNull()
    expect(await fetchImageBytes(async () => new Response('a', { headers: { 'Content-Length': '9' } }), 2)).toBeNull()
  })

  it('aborts transfers that never complete', async () => {
    vi.useFakeTimers()
    try {
      const fetcher = (signal: AbortSignal) => new Promise<Response>((_, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')), { once: true })
      })
      const assertion = expect(fetchImageBytes(fetcher, 2, 10)).rejects.toThrow()
      await vi.advanceTimersByTimeAsync(10)
      await assertion
    } finally {
      vi.useRealTimers()
    }
  })
})
