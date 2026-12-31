import { saveGame } from './store.ts'
import { parseGame } from './types.ts'

// local-games/ 는 git에서 제외되는 폴더. 여기 둔 게임 파일은 이 컴퓨터에서 실행할 때 자동으로 등록된다.
const files = import.meta.glob('../../local-games/*.mmgame.json', { eager: true, import: 'default' })

const KEY = 'mm-seeded'
let running: Promise<void> | undefined

async function seed() {
  const done = new Set<string>(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
  for (const [path, raw] of Object.entries(files)) {
    // 한 번 등록한 게임은 지우거나 고쳐도 다시 덮어쓰지 않는다.
    const id = `local-${path.split('/').pop()}`
    if (done.has(id)) continue
    await saveGame({ ...parseGame(raw), id })
    done.add(id)
    localStorage.setItem(KEY, JSON.stringify([...done]))
  }
}

export const seedLocalGames = () => (running ??= seed().catch((e) => console.error('게임 자동 등록 실패', e)))
