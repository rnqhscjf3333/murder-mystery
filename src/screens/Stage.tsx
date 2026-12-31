import { useEffect, useState } from 'react'
import { openChannel, type Message, type StageState } from '../lib/sync.ts'
import StageView from './StageView.tsx'

export default function Stage() {
  const [state, setState] = useState<StageState>({ kind: 'idle' })
  const [full, setFull] = useState(false)

  useEffect(() => {
    const channel = openChannel()
    channel.onmessage = (e: MessageEvent<Message>) => {
      if (e.data.type === 'state') setState(e.data.state)
    }
    channel.postMessage({ type: 'hello' } satisfies Message)
    const onFull = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFull)
    return () => {
      channel.close()
      document.removeEventListener('fullscreenchange', onFull)
    }
  }, [])

  return (
    <div className="stage-window" onClick={() => void document.documentElement.requestFullscreen()}>
      <StageView state={state} />
      {!full && <div className="hint">이 창을 TV로 옮긴 뒤 클릭하면 전체 화면이 됩니다</div>}
    </div>
  )
}
