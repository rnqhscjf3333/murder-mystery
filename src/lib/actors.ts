import type { Actor } from './sync.ts'
import type { Scene, Token } from './types.ts'

/** 대화 장면에 세울 인물과 지금 말하는 사람의 이름. 인물이 없는 장면이면 둘 다 비운다. */
export function stageActors(scene: Scene, cast: Token[] = []): { actors?: Actor[]; speaker?: string } {
  const actors = (scene.actors ?? []).flatMap((id) => {
    const token = cast.find((t) => t.id === id)
    return token?.sprite ? [{ id, image: token.sprite, active: id === scene.speaker }] : []
  })
  return { actors: actors.length ? actors : undefined, speaker: cast.find((t) => t.id === scene.speaker)?.name }
}
