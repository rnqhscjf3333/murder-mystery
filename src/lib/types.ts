import { unpack } from './pack.ts'

/** 그림에서 비출 지점(0~1)과 확대 배율. zoom 1이면 그림 전체 */
export type Focus = { x: number; y: number; zoom: number }
export const FULL: Focus = { x: 0.5, y: 0.5, zoom: 1 }

export const EFFECTS = {
  fog: '안개',
  old: '옛이야기 색감',
  lightning: '번개',
  blood: '핏자국',
  shake: '흔들림',
  lights: '축제 불빛',
  dark: '어둡게',
  heartbeat: '심장 박동',
  howl: '늑대 울음',
  sword: '칼소리',
  blackout: '암전',
} as const
export type Effect = keyof typeof EFFECTS

export const ICONS = ['love', 'guard', 'drug', 'heart', 'knife', 'anger', 'wolf', 'nowolf', 'moon', 'cancel', 'dead', 'escape', 'money'] as const
export type Icon = (typeof ICONS)[number]
/** 관계도에 놓는 인물. center면 둘레가 아니라 가운데에 놓는다. */
/** info: 소개 카드에 쓰는 글, no: 소개 카드 순서, sprite: 대화 장면에 세우는 상반신 그림 */
export type Token = { id: string; name: string; image: string; center?: boolean; info?: string; no?: number; sprite?: string }
/** 관계도 한 장면: 빛낼 인물, 화살표, 인물 옆 표시, 가운데 아래의 조합식 */
export type Board = {
  lit?: string[]
  links?: { from: string; to: string; icon?: Icon; plain?: boolean; cut?: boolean; bend?: number }[]
  badges?: { who: string; icon: Icon }[]
  formula?: (Icon | '+' | '=')[]
}

/** 여러 칸으로 나뉜 그림에서 밝게 보여줄 칸: 가로 위치(0~1) [왼쪽 위, 오른쪽 위, 오른쪽 아래, 왼쪽 아래] */
export type Spot = [number, number, number, number]
export type Scene = { id: string; text: string; image?: string; focus?: Focus; effects?: Effect[]; board?: Board; spot?: Spot; speaker?: string; actors?: string[] }
/** fixed: 정한 시간 / player: 시간 × 인원수 / turns: 한 사람씩 돌아가며 정한 시간 */
export type Scale = 'fixed' | 'player' | 'turns'
export type Phase = { id: string; name: string; minutes: number; guide: string; image?: string; scale?: Scale; profiles?: boolean; scenes?: Scene[] }
/** next: 이 엔딩 뒤에 이어서 고를 분기 / extra: 다 끝난 뒤 원할 때만 보여주는 장면 */
export type Ending = { id: string; name: string; scenes: Scene[]; next?: string[]; extra?: boolean }
/** outro: 어떤 엔딩이든 끝난 뒤 이어지는 장면 */
/** 진행 중에 고른 사람 이름으로 채우는 빈칸. key는 글에 그대로 들어가는 표시 */
export type Blank = { key: string; label: string }
export type Game = { id: string; title: string; cover?: string; intro: Scene[]; phases: Phase[]; endings: Ending[]; outro?: Scene[]; cast?: Token[]; players?: number; blanks?: Blank[] }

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
const num = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback
const focus = (v: unknown): Focus | undefined =>
  isObj(v) ? { x: num(v.x, 0, 1, 0.5), y: num(v.y, 0, 1, 0.5), zoom: num(v.zoom, 1, 4, 1) } : undefined
const effects = (v: unknown): Effect[] =>
  Array.isArray(v) ? v.filter((e): e is Effect => typeof e === 'string' && Object.hasOwn(EFFECTS, e)) : []
const icon = (v: unknown): v is Icon => ICONS.includes(v as Icon)
const objects = (v: unknown) => (Array.isArray(v) ? v.filter(isObj) : [])
const board = (v: unknown): Board | undefined =>
  isObj(v)
    ? {
        lit: Array.isArray(v.lit) ? v.lit.map(str) : undefined,
        links: objects(v.links).map((l) => ({
          from: str(l.from),
          to: str(l.to),
          icon: icon(l.icon) ? l.icon : undefined,
          plain: l.plain === true,
          cut: l.cut === true,
          bend: typeof l.bend === 'number' ? num(l.bend, -40, 40, 5) : undefined,
        })),
        badges: objects(v.badges).flatMap((b) => (icon(b.icon) ? [{ who: str(b.who), icon: b.icon }] : [])),
        formula: Array.isArray(v.formula) ? v.formula.filter((p) => p === '+' || p === '=' || icon(p)) : undefined,
      }
    : undefined
const spot = (v: unknown): Spot | undefined =>
  Array.isArray(v) && v.length === 4 ? (v.map((x) => num(x, 0, 1, 0)) as Spot) : undefined
const scene = (s: Record<string, unknown>): Scene => ({
  spot: spot(s.spot),
  speaker: str(s.speaker) || undefined,
  actors: Array.isArray(s.actors) ? s.actors.map(str) : undefined,
  board: board(s.board),
  id: uid(),
  text: str(s.text),
  image: image(s.image),
  focus: focus(s.focus),
  effects: effects(s.effects),
})

/** 불러온 파일 검사. 기존 게임을 덮어쓰지 않도록 id는 새로 만든다. */
export function parseGame(input: unknown): Game {
  const raw = unpack(input)
  if (!isObj(raw) || typeof raw.title !== 'string') throw new Error('게임 파일 형식이 아닙니다.')
  const endings = list(raw.endings)
  const ids = new Map(endings.map((e) => [str(e.id), uid()]))
  return {
    id: uid(),
    title: raw.title,
    players: raw.players === undefined ? undefined : num(raw.players, 1, 20, 8),
    blanks: objects(raw.blanks).flatMap((b) => (str(b.key) ? [{ key: str(b.key), label: str(b.label) }] : [])),
    cover: image(raw.cover),
    intro: list(raw.intro).map(scene),
    outro: raw.outro === undefined ? [] : list(raw.outro).map(scene),
    cast: objects(raw.cast).flatMap((t) => {
      const picture = image(t.image)
      return picture ? [{ id: str(t.id), name: str(t.name), image: picture, center: t.center === true, info: str(t.info), no: num(t.no, 0, 99, 0), sprite: image(t.sprite) }] : []
    }),
    phases: list(raw.phases).map((p) => ({
      id: uid(),
      name: str(p.name),
      minutes: Number(p.minutes) > 0 ? Number(p.minutes) : 0,
      guide: str(p.guide),
      image: image(p.image),
      profiles: p.profiles === true,
      scenes: p.scenes === undefined ? undefined : list(p.scenes).map(scene),
      scale: p.scale === 'player' || p.scale === 'turns' ? p.scale : 'fixed',
    })),
    endings: endings.map((e) => ({
      id: ids.get(str(e.id)) ?? uid(),
      name: str(e.name),
      scenes: list(e.scenes).map(scene),
      next: Array.isArray(e.next) ? e.next.flatMap((n) => ids.get(str(n)) ?? []) : [],
      extra: e.extra === true,
    })),
  }
}
