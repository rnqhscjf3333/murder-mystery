import type { Effect } from './types.ts'

// 음원 파일 없이 WebAudio로 만드는 타이머 효과음
let ctx: AudioContext | undefined

function tone(freq: number, start: number, length: number, volume: number, out?: AudioNode) {
  ctx ??= new AudioContext()
  void ctx.resume()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const at = ctx.currentTime + start
  osc.frequency.value = freq
  gain.gain.setValueAtTime(volume, at)
  gain.gain.exponentialRampToValueAtTime(0.001, at + length)
  osc.connect(gain).connect(out ?? ctx.destination)
  osc.start(at)
  osc.stop(at + length)
}

export const tick = () => tone(880, 0, 0.12, 0.15)
export const chime = () => [0, 0.6, 1.2].forEach((s) => tone(440, s, 1.2, 0.4))

function noise(out: AudioNode, start: number, length: number, volume: number, cutoff: number) {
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
  source.connect(filter).connect(gain).connect(out)
  source.start(ctx.currentTime + start)
}

// 음이 올라갔다가 길게 내려오는 늑대 울음
function howl(out: AudioNode) {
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
  osc.connect(gain).connect(out)
  osc.start(at)
  osc.stop(at + 3.6)
}

// 휙 휘두른 뒤 쇠가 맑게 울리는 칼소리
function sword(out: AudioNode) {
  ctx ??= new AudioContext()
  noise(out, 0.3, 0.25, 0.5, 6000)
  for (const at of [0.5, 1.15]) {
    for (const [freq, volume] of [[1180, 0.22], [1870, 0.16], [2960, 0.12], [4430, 0.08]]) {
      tone(freq * (at > 1 ? 1.07 : 1), at, 1.1, volume, out)
    }
  }
}

/** 장면 효과에 맞는 소리를 낸다. 돌려주는 함수를 부르면 서서히 줄어들며 멈춘다. */
export function playEffects(effects: Effect[]) {
  ctx ??= new AudioContext()
  void ctx.resume()
  const bus = ctx.createGain()
  bus.connect(ctx.destination)
  let beating: number | undefined
  if (effects.includes('lightning')) noise(bus, 0.9, 3.5, 0.9, 900)
  if (effects.includes('blood')) {
    tone(70, 0, 0.9, 0.7, bus)
    noise(bus, 0, 0.5, 0.8, 500)
  }
  if (effects.includes('sword')) sword(bus)
  if (effects.includes('howl')) howl(bus)
  if (effects.includes('heartbeat')) {
    const beat = () => {
      tone(55, 0, 0.18, 0.6, bus)
      tone(50, 0.28, 0.22, 0.45, bus)
    }
    beat()
    beating = window.setInterval(beat, 1200)
  }
  return () => {
    clearInterval(beating)
    const now = ctx!.currentTime
    bus.gain.setValueAtTime(1, now)
    bus.gain.linearRampToValueAtTime(0, now + 0.9)
    setTimeout(() => bus.disconnect(), 1000)
  }
}
