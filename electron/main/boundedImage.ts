export async function fetchImageBytes(
  fetcher: (signal: AbortSignal) => Promise<Response>,
  limit = 16 * 1024 * 1024,
  timeoutMs = 10_000
): Promise<Buffer | null> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined
  let stop: (() => void) | undefined
  const aborted = new Promise<never>((_, reject) => {
    stop = () => reject(new Error('Image transfer canceled'))
    controller.signal.addEventListener('abort', stop, { once: true })
  })
  try {
    const response = await Promise.race([fetcher(controller.signal), aborted])
    if (!response.ok || !response.body) return null
    const announced = response.headers.get('content-length')
    if (announced !== null && Number(announced) > limit) return null
    reader = response.body.getReader()
    let size = 0
    const chunks: Uint8Array[] = []
    for (;;) {
      const { done, value } = await Promise.race([reader.read(), aborted])
      if (done) return Buffer.concat(chunks, size)
      size += value.byteLength
      if (size > limit) return null
      if (value.byteLength) chunks.push(value)
    }
  } finally {
    if (stop) controller.signal.removeEventListener('abort', stop)
    clearTimeout(timer)
    controller.abort()
    if (reader) void reader.cancel().catch(() => {})
  }
}
