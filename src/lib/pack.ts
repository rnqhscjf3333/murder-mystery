// 여러 장면이 같은 그림을 쓰므로, 저장할 때는 그림을 images에 한 번씩만 담고 번호로 가리킨다.
type Json = Record<string, unknown>

function mapImages(value: unknown, fn: (image: string) => string | undefined): unknown {
  if (Array.isArray(value)) return value.map((v) => mapImages(v, fn))
  if (typeof value !== 'object' || value === null) return value
  return Object.fromEntries(
    Object.entries(value).map(([k, v]) => [k, (k === 'image' || k === 'cover' || k === 'sprite') && typeof v === 'string' ? fn(v) : mapImages(v, fn)]),
  )
}

export function pack<T extends object>(game: T): T & { images: string[] } {
  const index = new Map<string, number>()
  const packed = mapImages(game, (image) => {
    if (!index.has(image)) index.set(image, index.size)
    return `#${index.get(image)}`
  }) as T
  return { ...packed, images: [...index.keys()] }
}

export function unpack(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw
  const { images, ...game } = raw as Json
  if (!Array.isArray(images)) return raw
  return mapImages(game, (ref) => (ref.startsWith('#') ? (images[Number(ref.slice(1))] as string | undefined) : ref))
}
