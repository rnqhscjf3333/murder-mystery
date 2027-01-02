import type { Timer } from './run.ts'
import type { Board, Effect, Focus, Spot, Token } from './types.ts'

export type Actor = { id: string; image: string; active: boolean }

/** TV 화면에 보내는 내용. 엔딩 목록처럼 스포일러가 되는 정보는 담지 않는다. */
export type StageState =
  | { kind: 'idle' }
  | { kind: 'title'; title: string; cover?: string }
  | { kind: 'scene'; key: string; text: string; image?: string; focus?: Focus; effects?: Effect[]; typing: boolean; replay: number; board?: Board; cast?: Token[]; spot?: Spot; actors?: Actor[]; speaker?: string }
  | { kind: 'phase'; key: string; name: string; guide: string; image?: string; timer: Timer; turns?: { current: number; count: number }; profiles?: Token[] }
  | { kind: 'waiting' }
  | { kind: 'end'; title: string }

export type Message = { type: 'hello' } | { type: 'state'; state: StageState }

export const openChannel = () => new BroadcastChannel('mm-stage')
