import type { Game, Phase, Scene } from './types.ts'

export type Step =
  | { kind: 'title' }
  | { kind: 'scene'; scene: Scene; label: string }
  | { kind: 'phase'; phase: Phase }
  | { kind: 'choose' }
  | { kind: 'end' }

export function buildSteps(game: Game, endingId: string | null): Step[] {
  const ending = game.endings.find((e) => e.id === endingId)
  return [
    { kind: 'title' },
    ...game.intro.map((scene, i): Step => ({ kind: 'scene', scene, label: `줄거리 ${i + 1}/${game.intro.length}` })),
    ...game.phases.map((phase): Step => ({ kind: 'phase', phase })),
    { kind: 'choose' },
    ...(ending
      ? [
          ...ending.scenes.map((scene, i): Step => ({ kind: 'scene', scene, label: `엔딩 ${i + 1}/${ending.scenes.length}` })),
          { kind: 'end' } as Step,
        ]
      : []),
  ]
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

export type Progress = { gameId: string; index: number; endingId: string | null; timer: Timer | null }

const KEY = 'mm-progress'
export function loadProgress(): Progress | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Progress | null
  } catch {
    return null
  }
}
export const saveProgress = (p: Progress) => localStorage.setItem(KEY, JSON.stringify(p))
export const clearProgress = () => localStorage.removeItem(KEY)
