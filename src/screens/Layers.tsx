import { useEffect, useState, type ReactNode } from 'react'

type Layer = { id: string; node: ReactNode }

/** 빠지는 효과를 바로 없애지 않고 서서히 사라지게 한다. */
export default function Layers({ items }: { items: Layer[] }) {
  const ids = items.map((i) => i.id).join()
  const [last, setLast] = useState({ ids, items })
  const [leaving, setLeaving] = useState<Layer[]>([])
  const here = (layer: Layer) => items.some((i) => i.id === layer.id)

  if (last.ids !== ids) {
    setLeaving([...leaving, ...last.items].filter((l) => !here(l)))
    setLast({ ids, items })
  }

  useEffect(() => {
    if (!leaving.length) return
    const timer = setTimeout(() => setLeaving([]), 1000)
    return () => clearTimeout(timer)
  }, [leaving])

  // 순서가 바뀌면 진행 중인 애니메이션이 처음부터 다시 돌 수 있어 id 순으로 고정한다.
  return [...leaving.filter((l) => !here(l)).map((l) => ({ ...l, out: true })), ...items.map((l) => ({ ...l, out: false }))]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((l) => (
      <div key={l.id} className={l.out ? 'fx leaving' : 'fx'}>
        {l.node}
      </div>
    ))
}
