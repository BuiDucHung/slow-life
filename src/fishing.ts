import { Vector3 } from 'three'
import { clamp, onDock, onPorch, radius, species, type Progress } from './data'
import type { EnvironmentController } from './environment'

export type Stage = 'ready' | 'charge' | 'cast' | 'wait' | 'bite' | 'fight' | 'caught'
export type Catch = { id: number; length: number; weight: number; best: boolean }
export type Fx = 'cast' | 'splash' | 'bite' | 'lost' | 'land' | 'tick'
export class Fishing {
  stage: Stage = 'ready'
  time = 0
  holding = false
  power = 0
  distance = 0
  tension = 0
  progress = 0
  valid = false
  near = false
  twitch = false
  surge = false
  float = new Vector3()
  target = new Vector3()
  private origin = new Vector3()
  private start = new Vector3()
  private patience = 0
  private danger = 0
  private nextSplash = 0
  private fishId = 0
  private force = 0
  private size = 0
  result?: Catch
  constructor(private effect: (fx: Fx) => void, private hint: (text:string) => void) {}

  private set(stage: Stage) {
    this.stage = stage
    this.time = 0
  }
  reset() {
    this.set('ready')
    this.power = this.tension = this.progress = this.danger = 0
    this.twitch = this.surge = this.holding = false
    this.result = undefined
  }
  aim(player: Progress) {
    const { x,z,yaw } = player
    this.near = onDock(x,z) || (!onPorch(x,z) && radius(x,z) < 1.135)
    this.distance = 5 + 20 * this.power
    this.target.set(x - Math.sin(yaw) * this.distance, 0, z - Math.cos(yaw) * this.distance)
    this.valid = this.near && radius(this.target.x,this.target.z) < 0.985 && !onDock(this.target.x,this.target.z)
  }
  press() {
    if (this.stage === 'ready') {
      if (!this.near) return this.hint('Đến gần bờ hồ hoặc bước lên bến gỗ')
      this.set('charge')
    } else if (this.stage === 'bite') {
      this.set('fight')
      this.tension = 0.38
      this.nextSplash = 0
      this.effect('splash')
    } else if (this.stage === 'wait') {
      this.hint('Chờ phao chìm rồi nhấn giật cần')
    }
    this.holding = true
  }
  release(player: Progress, tip: Vector3) {
    this.holding = false
    if (this.stage !== 'charge') return
    this.aim(player)
    if (!this.valid) {
      this.reset()
      this.hint('Hướng cần ra hồ hoặc tăng lực quăng')
      return
    }
    this.start.copy(tip)
    this.float.copy(tip)
    this.origin.set(player.x, 0, player.z)
    this.set('cast')
    this.effect('cast')
  }
  cancel() {
    if (this.stage === 'ready' || this.stage === 'caught') return
    this.reset()
    this.hint('Đã thu dây')
  }
  private selectFish(env: EnvironmentController) {
    const hour = env.time.hour
    const twilight = Math.abs(env.time.sunHeight) < 0.32
    const deep = radius(this.target.x,this.target.z) < 0.48
    const rain = env.weather === 'rain'
    const cool = hour < 9 || env.weather === 'mist'
    const weights = [
      (deep ? 16 : 43) * (env.daylight > 0.5 ? 1 : 0.62),
      23 + (twilight ? 14 : 0) + (rain ? 13 : 0),
      14 + (Math.abs(this.target.x) > 6 ? 18 : 0) + (hour > 12 && hour < 17 ? 6 : 0),
      4 + (deep ? 13 : 0) + (cool ? 15 : 0)
    ]
    let roll = Math.random() * weights.reduce((a,b) => a + b)
    this.fishId = Math.max(0, weights.findIndex(w => (roll -= w) <= 0))
    const fish = species[this.fishId]
    this.size = Math.random() ** 1.45
    this.force = fish.force * (0.85 + this.size * 0.31) * (1 + env.rain * 0.09 + (twilight ? 0.04 : 0))
    this.patience = (5 + Math.random() * 9) * (rain || twilight ? 0.8 : 1) * (env.daylight < 0.4 ? 1.14 : 1)
  }
  private lose(reason: string) {
    this.effect('lost')
    this.reset()
    this.hint(reason)
  }
  update(dt: number, player: Progress, env: EnvironmentController, t: number) {
    this.time += dt
    const bob = Math.sin(t * 3.8) * (0.014 + env.wind * 0.0012)
    switch (this.stage) {
      case 'ready':
      case 'charge':
        this.power = this.stage === 'charge' ? Math.min(1,this.time / 1.55) : 0
        this.aim(player)
        break
      case 'cast': {
        const f = clamp(this.time / (0.62 + this.power * 0.57))
        this.float.lerpVectors(this.start, this.target, f)
        this.float.y += (2.4 + this.power * 2) * 4 * f * (1-f)
        if (f === 1) {
          this.effect('splash')
          this.selectFish(env)
          this.set('wait')
        }
        break
      }
      case 'wait':
        this.twitch = this.time > this.patience - 1.3
        this.float.y = bob + (this.twitch ? Math.sin(t * 22) * 0.056 : 0)
        if (this.time >= this.patience) {
          this.set('bite')
          this.float.y = -0.57
          this.effect('bite')
        }
        break
      case 'bite':
        if (this.time > 3.3) this.lose('Cá đã nhả mồi. Thử lại nhé!')
        break
      case 'fight': {
        const fish = species[this.fishId]
        const phase = this.time * fish.speed
        const pull = (0.21 * Math.sin(phase) + 0.105 * Math.sin(2.4 * phase) + 0.085) * this.force
        this.surge = pull > 0.22
        this.tension = clamp(this.tension + dt * ((this.holding ? 0.34 : -0.51) + pull))
        const unsafe = this.tension < 0.1 || this.tension > 0.91
        this.danger = unsafe ? this.danger + dt : Math.max(0, this.danger - dt * 2.5)
        if (this.danger >= 1.23) {
          this.lose(this.tension > 0.9 ? 'Dây đã đứt. Nhả sớm hơn khi cá kéo mạnh.' : 'Dây chùng quá lâu. Cá đã thoát!')
          break
        }
        const gain = this.holding && !unsafe ? 0.235 / (this.force + 0.2) : -0.014 * this.force
        this.progress = clamp(this.progress + gain * dt)
        this.float.lerpVectors(this.target, this.origin, 0.87 * this.progress)
        const side = Math.sin(phase) * this.force * (1 - this.progress) * 0.87
        this.float.x += side * Math.cos(player.yaw)
        this.float.z -= side * Math.sin(player.yaw)
        this.float.y = bob - 0.05 + Math.sin(phase * 4) * 0.055
        if (this.surge && this.time > this.nextSplash) {
          this.effect('splash')
          this.nextSplash = this.time + 1.25
        }
        if (this.progress === 1) {
          const length = Math.round((fish.min + (fish.max - fish.min) * this.size) * 10) / 10
          this.result = { id: this.fishId, length, weight: Math.round(fish.mass * length ** 3 / 1000) / 100,
            best: length > player.journal[this.fishId].length }
          this.set('caught')
          this.holding = false
          this.effect('land')
        }
        break
      }
    }
  }
}
