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
