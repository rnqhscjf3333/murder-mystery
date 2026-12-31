import type { Effect } from './types.ts'

// 음원 파일 없이 WebAudio로 만드는 타이머 효과음
let ctx: AudioContext | undefined

function tone(freq: number, start: number, length: number, volume: number) {
  ctx ??= new AudioContext()
  void ctx.resume()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const at = ctx.currentTime + start
  osc.frequency.value = freq
  gain.gain.setValueAtTime(volume, at)
  gain.gain.exponentialRampToValueAtTime(0.001, at + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(at)
  osc.stop(at + length)
}

export const tick = () => tone(880, 0, 0.12, 0.15)
export const chime = () => [0, 0.6, 1.2].forEach((s) => tone(440, s, 1.2, 0.4))

function noise(start: number, length: number, volume: number, cutoff: number) {
  ctx ??= new AudioContext()
  void ctx.resume()
  const buffer = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.02
    data[i] = last * 6 * (1 - i / data.length) * (0.6 + 0.4 * Math.sin(i / 2200))
  }
  const source = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gain = ctx.createGain()
  source.buffer = buffer
  filter.type = 'lowpass'
  filter.frequency.value = cutoff
  gain.gain.value = volume
  source.connect(filter).connect(gain).connect(ctx.destination)
  source.start(ctx.currentTime + start)
  return source
}

// 음이 올라갔다가 길게 내려오는 늑대 울음
function howl() {
  ctx ??= new AudioContext()
  void ctx.resume()
  const at = ctx.currentTime + 0.3
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(260, at)
  osc.frequency.exponentialRampToValueAtTime(620, at + 0.8)
  osc.frequency.setValueAtTime(620, at + 2)
  osc.frequency.exponentialRampToValueAtTime(330, at + 3.5)
  gain.gain.setValueAtTime(0.001, at)
  gain.gain.exponentialRampToValueAtTime(0.25, at + 0.6)
  gain.gain.exponentialRampToValueAtTime(0.001, at + 3.6)
  osc.connect(gain).connect(ctx.destination)
  osc.start(at)
  osc.stop(at + 3.6)
}

/** 장면 효과에 맞는 소리를 낸다. 돌려주는 함수를 부르면 멈춘다. */
export function playEffects(effects: Effect[]) {
  const timers: number[] = []
  const sources: AudioBufferSourceNode[] = []
  if (effects.includes('lightning')) sources.push(noise(0.9, 3.5, 0.9, 900))
  if (effects.includes('blood')) {
    tone(70, 0, 0.9, 0.7)
    sources.push(noise(0, 0.5, 0.8, 500))
  }
  if (effects.includes('howl')) howl()
  if (effects.includes('heartbeat')) {
    const beat = () => {
      tone(55, 0, 0.18, 0.6)
      tone(50, 0.28, 0.22, 0.45)
    }
    beat()
    timers.push(window.setInterval(beat, 1200))
  }
  return () => {
    timers.forEach(clearInterval)
    sources.forEach((s) => s.stop())
  }
}
