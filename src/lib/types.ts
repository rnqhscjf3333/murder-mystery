export type Scene = { id: string; text: string; image?: string }
export type Phase = { id: string; name: string; minutes: number; guide: string; image?: string }
export type Ending = { id: string; name: string; scenes: Scene[] }
export type Game = { id: string; title: string; intro: Scene[]; phases: Phase[]; endings: Ending[] }

export const uid = () => Math.random().toString(36).slice(2, 10)

export const newScene = (image?: string): Scene => ({ id: uid(), text: '', image })
export const newPhase = (name = '새 단계', minutes = 10): Phase => ({ id: uid(), name, minutes, guide: '' })
export const newEnding = (name: string): Ending => ({ id: uid(), name, scenes: [newScene()] })

export const newGame = (): Game => ({
  id: uid(),
  title: '새 게임',
  intro: [newScene()],
  phases: [newPhase('자기소개', 5), newPhase('조사', 20), newPhase('토론', 15), newPhase('투표', 3)],
  endings: [newEnding('범인 검거 성공'), newEnding('범인 검거 실패')],
})

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const list = (v: unknown) => {
  if (!Array.isArray(v) || !v.every(isObj)) throw new Error('게임 파일 형식이 아닙니다.')
  return v
}
const image = (v: unknown) => (typeof v === 'string' && v.startsWith('data:image/') ? v : undefined)
const scene = (s: Record<string, unknown>): Scene => ({ id: uid(), text: str(s.text), image: image(s.image) })

/** 불러온 파일 검사. 기존 게임을 덮어쓰지 않도록 id는 새로 만든다. */
export function parseGame(raw: unknown): Game {
  if (!isObj(raw) || typeof raw.title !== 'string') throw new Error('게임 파일 형식이 아닙니다.')
  return {
    id: uid(),
    title: raw.title,
    intro: list(raw.intro).map(scene),
    phases: list(raw.phases).map((p) => ({
      id: uid(),
      name: str(p.name),
      minutes: Number(p.minutes) > 0 ? Number(p.minutes) : 0,
      guide: str(p.guide),
      image: image(p.image),
    })),
    endings: list(raw.endings).map((e) => ({ id: uid(), name: str(e.name), scenes: list(e.scenes).map(scene) })),
  }
}
