import { getGame, saveGame } from './store.ts'
import { parseGame, uid } from './types.ts'

// local-games/ 는 git에서 제외되는 폴더. 여기 둔 게임 파일은 이 컴퓨터에서 실행할 때 자동으로 등록된다.
const files = import.meta.glob('../../local-games/*.mmgame.json', { eager: true, import: 'default' })

const KEY = 'mm-seeded'
let running: Promise<void> | undefined

async function seed() {
  const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
  // 예전에는 id 목록만 저장했다.
  const done: Record<string, number> = Array.isArray(saved)
    ? Object.fromEntries(saved.map((id) => [id, 1]))
    : (saved as Record<string, number>)
  for (const [path, raw] of Object.entries(files)) {
    const id = `local-${path.split('/').pop()}`
    const version = (raw as { version?: number }).version ?? 1
    if ((done[id] ?? 0) >= version) continue
    // 파일이 새 버전이면 교체하되, 직접 고쳤을 수 있으니 기존 게임은 사본으로 남긴다.
    const old = await getGame(id)
    if (old) await saveGame({ ...old, id: uid(), title: `${old.title} (이전)` })
    await saveGame({ ...parseGame(raw), id })
    done[id] = version
    localStorage.setItem(KEY, JSON.stringify(done))
  }
}

export const seedLocalGames = () => (running ??= seed().catch((e) => console.error('게임 자동 등록 실패', e)))
