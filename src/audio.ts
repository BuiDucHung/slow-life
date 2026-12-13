import type { EnvironmentController } from './environment'
import type { Fx } from './fishing'
import { clamp } from './data'

export class LakeAudio {
  private ctx?: AudioContext
  private master!: GainNode
  private buffer!: AudioBuffer
  private wind!: GainNode
  private waves!: GainNode
  private rain!: GainNode
  private roof!: GainNode
  private fire!: GainNode
  private birdAt = 0
  private stepAt = 0
  private reelAt = 0
  private crackleAt = 0
  enable() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const c = this.ctx = new AudioContext()
      this.master = c.createGain()
      this.master.gain.value = 0
      this.master.connect(c.destination)
      this.buffer = c.createBuffer(1, c.sampleRate * 5, c.sampleRate)
      const samples = this.buffer.getChannelData(0)
      for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2 - 1
      this.wind = this.noise(390)
      this.waves = this.noise(930)
      this.rain = this.noise(4800)
      this.roof = this.noise(1700)
      this.fire = this.noise(240)
    }
    void this.ctx.resume()
  }
  private noise(freq:number, duration = 0, volume = 0) {
    const c = this.ctx!
    const source = c.createBufferSource()
    source.buffer = this.buffer
    source.loop = true
    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = 0.85
    const gain = c.createGain()
    gain.gain.value = volume
    source.connect(filter).connect(gain).connect(this.master)
    source.start(0,Math.random()*4)
    if (duration) {
      gain.gain.exponentialRampToValueAtTime(0.0001,c.currentTime + duration)
      source.stop(c.currentTime + duration)
    }
    return gain
  }
  private chirp(start:number, end:number, duration:number, volume:number, delay=0) {
    const c = this.ctx!
    const at = c.currentTime + delay
    const voice = c.createOscillator()
    voice.frequency.setValueAtTime(start, at)
    voice.frequency.exponentialRampToValueAtTime(end, at + duration)
    const gain = c.createGain()
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(volume, at + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    voice.connect(gain).connect(this.master)
    voice.start(at)
    voice.stop(at + duration)
  }
  effect(fx: Fx) {
    if (!this.ctx) return
    switch (fx) {
      case 'cast': this.noise(2150, 0.67, 0.24); break
      case 'splash': this.noise(1150, 0.6, 0.6); this.chirp(175,540,0.16,0.07); break
      case 'lost': this.chirp(340,105,0.42,0.11); break
      case 'bite': this.chirp(1050,1460,0.42,0.16); this.chirp(1280,1650,0.4,0.11,0.14); break
      case 'land': [523,659,784,1047].forEach((hz,i) => this.chirp(hz,hz,1,0.09,0.13*i)); break
      case 'tick': this.chirp(390,180,0.08,0.08); break
    }
  }
  update(env:EnvironmentController, volume:number, inside:boolean, distance:number,
    step: 'wood' | 'stone' | 'grass' | null, reel:boolean) {
    const c = this.ctx
    if (!c) return
    const t = c.currentTime
    const adjust = (node: GainNode, value: number) => node.gain.setTargetAtTime(value,t,0.12)
    adjust(this.master,volume)
    adjust(this.wind,(0.045 + clamp(env.wind / 40) * 0.12) * (1 + 0.27*Math.sin(t*0.53)) * (inside ? 0.25 : 1))
    adjust(this.waves,(0.045 + Math.sin(t*1.7)*0.022) * clamp(1-distance/14))
    adjust(this.rain,env.rain * (inside ? 0.035 : 0.11))
    adjust(this.roof,inside ? env.rain * 0.17 : 0)
    adjust(this.fire,inside ? 0.11 : 0)
    if (inside && t > this.crackleAt) {
      this.noise(1700,0.1,0.06 + Math.random()*0.12)
      this.crackleAt = t + 0.06 + Math.random()*0.6
    }
    if (t > this.birdAt && !inside) {
      const freq = 1850 + Math.random()*1100
      const loudness = 0.03 * (1-env.rain*0.8)
      if (env.daylight > 0.35) {
        this.chirp(freq, freq*1.44,0.25,loudness)
        this.chirp(freq*1.25,freq,0.31,loudness,0.24)
      } else {
        for(let i=0;i<4;i++) this.chirp(3800,3900,0.08,0.009,i*0.112)
      }
      this.birdAt = t + 2 + Math.random()*6
    }
    if (step && t > this.stepAt) {
      this.noise({wood:340,stone:1320,grass:2900}[step],0.24,0.19)
      if (step==='wood') this.chirp(134,70,0.19,0.095)
      this.stepAt = t + 0.41
    }
    if (reel && t > this.reelAt) {
      this.noise(2700,0.064,0.22)
      this.reelAt = t + 0.085
    }
  }
  suspend() { void this.ctx?.suspend() }
}
