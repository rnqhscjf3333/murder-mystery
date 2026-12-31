import { useEffect, useState } from 'react'

export default function Typed({ text, typing }: { text: string; typing: boolean }) {
  const [count, setCount] = useState(typing ? 0 : text.length)
  useEffect(() => {
    if (!typing) return
    const id = setInterval(() => setCount((c) => Math.min(c + 1, text.length)), 35)
    return () => clearInterval(id)
  }, [text, typing])
  const shown = typing ? count : text.length
  // 아직 안 나온 글자도 자리를 차지하게 해서 줄이 밀리지 않게 한다.
  return (
    <>
      {text.slice(0, shown)}
      <span className="unseen">{text.slice(shown)}</span>
    </>
  )
}
