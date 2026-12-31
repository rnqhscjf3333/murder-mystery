import type { Ending, Game, Phase, Scene } from './types.ts'

export type Step =
  | { kind: 'title' }
  | { kind: 'scene'; scene: Scene; label: string }
  | { kind: 'phase'; phase: Phase }
  | { kind: 'choose'; options: Ending[]; depth: number }
  | { kind: 'end'; extras: Ending[]; depth: number }

const scenes = (list: Scene[], name: string): Step[] =>
  list.map((scene, i) => ({ kind: 'scene', scene, label: `${name} ${i + 1}/${list.length}` }))

/** path: 지금까지 고른 엔딩 분기들. 아직 안 고른 갈림길에서 목록이 끝난다. */
export function buildSteps(game: Game, path: string[]): Step[] {
  const steps: Step[] = [
    { kind: 'title' },
    ...scenes(game.intro, '줄거리'),
    ...game.phases.map((phase): Step => ({ kind: 'phase', phase })),
  ]
  const followed = new Set(game.endings.flatMap((e) => e.next ?? []))
  let options = game.endings.filter((e) => !e.extra && !followed.has(e.id))
  let depth = 0
  // depth 제한은 분기가 서로를 가리키는 설정 실수를 막는다.
  while (options.length && depth <= game.endings.length) {
    steps.push({ kind: 'choose', options, depth })
    const chosen = options.find((e) => e.id === path[depth])
    if (!chosen) return steps
    steps.push(...scenes(chosen.scenes, '엔딩'))
    options = game.endings.filter((e) => chosen.next?.includes(e.id) && !e.extra)
    depth++
  }
  const extras = game.endings.filter((e) => e.extra)
  steps.push({ kind: 'end', extras, depth })
  const extra = extras.find((e) => e.id === path[depth])
  if (extra) steps.push(...scenes(extra.scenes, extra.name), { kind: 'end', extras: [], depth: depth + 1 })
  return steps
}

export const phaseMinutes = (phase: Phase, players: number) =>
  phase.scale === 'player' || phase.scale === 'turns' ? phase.minutes * players : phase.minutes

/** 돌아가며 발표할 때 지금 몇 번째 사람인지와 그 사람의 남은 시간 */
export function turnAt(left: number, count: number, turnMs: number) {
  const current = Math.min(count, Math.max(1, Math.floor((count * turnMs - left) / turnMs) + 1))
  return { current, left: Math.max(0, left - (count - current) * turnMs) }
}

export type Timer = { endsAt: number | null; remainingMs: number; totalMs: number }

export const newTimer = (minutes: number): Timer => ({ endsAt: null, remainingMs: minutes * 60_000, totalMs: minutes * 60_000 })
export const remaining = (t: Timer, now = Date.now()) => (t.endsAt === null ? t.remainingMs : Math.max(0, Math.min(t.remainingMs, t.endsAt - now)))
export const startTimer = (t: Timer): Timer => (t.remainingMs > 0 ? { ...t, endsAt: Date.now() + t.remainingMs } : t)
export const pauseTimer = (t: Timer): Timer => ({ ...t, endsAt: null, remainingMs: remaining(t) })
export const addTime = (t: Timer, ms: number): Timer => {
  const left = Math.max(0, remaining(t) + ms)
  return {
    totalMs: Math.max(t.totalMs, left),
    remainingMs: left,
    endsAt: t.endsAt === null || left === 0 ? null : Date.now() + left,
  }
}

export type Progress = { gameId: string; index: number; path: string[]; players: number; timer: Timer | null }
export const newProgress = (gameId: string, players = 8): Progress => ({ gameId, index: 0, path: [], players, timer: null })

const KEY = 'mm-progress'
export function loadProgress(): Progress | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Progress | null
    return saved && { ...newProgress(saved.gameId), ...saved }
  } catch {
    return null
  }
}
export const saveProgress = (p: Progress) => localStorage.setItem(KEY, JSON.stringify(p))
export const clearProgress = () => localStorage.removeItem(KEY)
