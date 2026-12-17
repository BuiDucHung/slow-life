import { Vector3 } from 'three'
import { clamp, onDock, onPorch, radius, species, type Progress } from './data'
import { waters } from './collection'
import { strength } from './market'
import { boats, openWater } from './boating'
import type { EnvironmentController } from './environment'

export type Stage = 'ready' | 'charge' | 'cast' | 'wait' | 'bite' | 'fight' | 'caught' | 'fall'
export type Catch = { id: number; length: number; weight: number; best: boolean }
export type Fx = 'cast' | 'splash' | 'nibble' | 'bite' | 'lost' | 'land' | 'tick' | 'sip' | 'clink' | 'fall' | 'surface' | 'return'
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
  private nibbles:number[]=[]
  private nibbleAge=1
  helpers=0
  get impact(){
    const load=.18+.82*clamp(Math.log(1+this.weight)/5.3)
    if(this.stage==='bite') return load*(.18+Math.exp(-this.time*4))
    if(this.stage==='fight') return load*(.15+this.tension*.32+(this.surge?.34:0)+.55*Math.exp(-this.time*6))
    return this.stage==='wait' && this.twitch?.09:0
  }
  surge = false
  float = new Vector3()
  target = new Vector3()
  private origin = new Vector3()
  private start = new Vector3()
  private patience = 0
  private danger = 0
  private nextSplash = 0
  fishId = 0
  weight = 0
  length = 0
  balance = 1
  bracing = false
  wasSeated = false
  risk = false
  usedBait = false
  private splashdown = false
  private surfaced = false
  get heavy() { return this.weight >= 30 }
  get giant() { return this.weight >= 100 }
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
    this.helpers=0
    this.nibbleAge=1
    this.weight = this.length = 0
    this.balance = 1
    this.risk = this.bracing = this.splashdown = this.surfaced = this.usedBait = false
    this.result = undefined
  }
  aim(player: Progress, seated=false) {
    const boat=boats[player.boat],chair=seated&&!boat
    const x=chair?-.94:player.x, z=chair?17.78:player.z, yaw=player.yaw
    this.origin.set(x,0,z)
    this.near = boat ? seated : onDock(x,z) || (!onPorch(x,z) && radius(x,z) < 1.135)
    this.distance = 5 + (20+strength(player)*8) * this.power
    if(boat){
      this.valid=false
      if(!seated) return
      const dx=Math.sin(yaw),dz=Math.cos(yaw)
      // Limit a cast to the unobstructed water ahead of the hull.
      for(let d=.25;d<=this.distance+.25;d+=.25){
        if(!openWater(player.place,x-dx*d,z-dz*d)){
          this.distance=d-.25
          break
        }
      }
      this.target.set(x-dx*this.distance,0,z-dz*this.distance)
      this.valid=this.distance>boat.size+.35
      return
    }
    this.target.set(x - Math.sin(yaw) * this.distance, 0, z - Math.cos(yaw) * this.distance)
    this.valid = this.near && radius(this.target.x,this.target.z) < 0.985 && !onDock(this.target.x,this.target.z)
  }
  press(seated=false) {
    if (this.stage === 'ready') {
      if (!this.near) return this.hint('Đến gần bờ hồ hoặc bước lên bến gỗ')
      this.set('charge')
    } else if (this.stage === 'bite') {
      this.wasSeated=seated
      this.set('fight')
      this.twitch=false
      this.tension = 0.38
      this.nextSplash = 0
      this.effect('splash')
    } else if (this.stage === 'wait') {
      return this.lose('Giật sớm quá! Chờ phao chìm hẳn rồi giật cần.')
    }
    this.holding = true
  }
  release(player: Progress, tip: Vector3, seated=false) {
    this.holding = false
    if (this.stage !== 'charge') return
    this.aim(player,seated)
    if (!this.valid) {
      this.reset()
      this.hint('Hướng cần ra hồ hoặc tăng lực quăng')
      return
    }
    this.start.copy(tip)
    this.float.copy(tip)
    this.usedBait=player.bigBait && (!player.adventure || player.bait>0)
    if(this.usedBait && player.adventure) {
      player.bait--
      if(!player.bait) player.bigBait=false
    }
    this.set('cast')
    this.effect('cast')
  }
  cancel() {
    if (this.stage === 'ready' || this.stage === 'caught' || this.stage === 'fall') return
    const escaped=this.stage==='fight'
    this.reset()
    this.hint(escaped?'Đã buông cần, bạn vẫn an toàn!':'Đã thu dây')
  }
  private selectFish(env: EnvironmentController,place:number) {
    const hour = env.time.hour
    const twilight = Math.abs(env.time.sunHeight) < 0.32
    const deep = radius(this.target.x,this.target.z) < 0.48
    const rain = env.weather === 'rain'
    const cool = hour < 9 || env.weather === 'mist'
    const pool=waters[place]
    const weights=pool.map(f=>{
      let w=[35,24,15,9,6,3,1][f.rank]
      if(f.id===0 && env.daylight<.5) w*=.62
      if(f.id===1 && (twilight || rain) || f.id===2 && Math.abs(this.target.x)>6 || f.id===3 && cool) w*=1.8
      if(f.rank>=2) w*=deep?1.8:.67
      if(f.rank>=4) w*=this.usedBait?9:1
      if(this.usedBait && f.kg<30) w*=.22
      return w
    })
    let roll = Math.random() * weights.reduce((a,b) => a+b)
    this.fishId = pool[Math.max(0, weights.findIndex(w => (roll -= w) <= 0))].id
    const fish = species[this.fishId]
    this.size = this.usedBait ? .48+.52*Math.random() : Math.random() ** 1.35
    this.length = Math.round((fish.min + (fish.max - fish.min) * this.size) * 10) / 10
    this.weight = Math.max(.01, Math.round(fish.kg*(this.length/fish.max)**3*100)/100)
    this.force = fish.force * (0.85 + this.size * 0.31) * (1 + env.rain * 0.09 + (twilight ? 0.04 : 0))
    this.patience = (5 + Math.random() * 9) * (rain || twilight ? 0.8 : 1) * (env.daylight < 0.4 ? 1.14 : 1)
    this.nibbles=Array.from({length:2+Math.floor(Math.random()*2)},(_,i)=>this.patience-.75-i*(.68+Math.random()*.27))
  }
  private lose(reason: string) {
    this.effect('lost')
    this.reset()
    this.hint(reason)
  }
  update(dt: number, player: Progress, env: EnvironmentController, t: number, falls=true, seated=false) {
    this.time += dt
    const bob = Math.sin(t * 3.8) * (0.014 + env.wind * 0.0012)
    switch (this.stage) {
      case 'ready':
      case 'charge':
        this.power = this.stage === 'charge' ? Math.min(1,this.time / 1.55) : 0
        this.aim(player,seated)
        break
      case 'cast': {
        const f = clamp(this.time / (0.62 + this.power * 0.57))
        this.float.lerpVectors(this.start, this.target, f)
        this.float.y += (2.4 + this.power * 2) * 4 * f * (1-f)
        if (f === 1) {
          this.effect('splash')
          this.selectFish(env,player.place)
          this.set('wait')
        }
        break
      }
      case 'wait':
        this.nibbleAge+=dt
        if(this.nibbles.length && this.time>=this.nibbles[this.nibbles.length-1]){
          this.nibbles.pop()
          this.nibbleAge=0
          this.effect('nibble')
        }
        this.twitch=this.nibbleAge<.39
        this.float.y=bob-(this.twitch?Math.sin(this.nibbleAge*8)*.15:0)
        if (this.time >= this.patience) {
          this.twitch=false
          this.set('bite')
          this.float.y = -0.57
          this.effect('bite')
        }
        break
      case 'bite':
        if (this.time > 3.3) this.lose('Cá đã nhả mồi. Thử lại nhé!')
        break
      case 'fall':
        if(this.time>=.86 && !this.splashdown){ this.splashdown=true; this.effect('fall') }
        if(this.time>=3.2 && !this.surfaced){ this.surfaced=true; this.effect('surface') }
        if(this.time>=5.1) {
          const msg=species[this.fishId].name+' '+Math.round(this.weight).toLocaleString('vi-VN')+' kg vừa câu ngược bạn!'
          this.reset()
          this.effect('return')
          this.hint(msg)
        }
        break
      case 'fight': {
        const fish = species[this.fishId]
        const gear=(n:number)=>player.adventure && player.gear.includes(n)
        const phase = this.time * fish.speed
        const roll=fish.shape==='croc', dash=fish.shape==='shark'||fish.shape==='hammer'
        const pattern=roll ? .16*Math.sin(phase*4.4) : dash ? .24*Math.max(0,Math.cos(phase*1.6))**7 :
          fish.id===29 ? .2*Math.max(0,Math.sin(phase))**6 : 0
        const boost=strength(player)+Math.min(4,this.helpers)*.17
        const pull = (.19*Math.sin(phase)+.094*Math.sin(2.4*phase)+.07+pattern)*this.force*(gear(3)?.78:1)/(1+boost*.65)
        this.surge=pull>.22
        this.risk=this.giant && (player.adventure || falls)
        const support=gear(4) && this.tension>.76
        const brace=this.bracing && this.risk
        const change=(this.holding?.34:-.56) + pull - (support?.18:0) - (brace && this.holding?.16:0)
        this.tension=clamp(this.tension+dt*change)
        // For giants, loss of footing replaces a broken line at high tension.
        if(this.risk) {
          const grip=(gear(0)?.78:1)*(gear(2)&&this.wasSeated?.72:1)*(1-(boats[player.boat]?.grip??0)/100)/(1+boost)
          const drain=(.24+(this.surge?.19:0)+(this.tension>.91?.22:0))*grip
          const recover=gear(1)?.48:.32
          this.balance=clamp(this.balance+dt*(this.tension>.72 ?
            -(brace?drain*.25:drain) : recover*(brace?1.8:1)))
          if(this.balance===0){
            this.set('fall')
            this.holding=this.bracing=false
            player.falls++
            break
          }
        } else this.balance=1
        const unsafe = this.tension < .1 || this.tension > .91
        this.danger = unsafe && !(this.risk && this.tension>.91) ? this.danger + dt : Math.max(0, this.danger - dt * 2.5)
        if (this.danger >= 1.23) {
          this.lose(this.tension > .9 ? 'Dây đã đứt. Nhả sớm hơn khi cá kéo mạnh.' : 'Dây chùng quá lâu. Cá đã thoát!')
          break
        }
        const gain = this.holding && !unsafe ? .235*(gear(3)?1.23:1)*(brace?.72:1) / (this.force + .2) : -.014*this.force
        this.progress = clamp(this.progress + gain * dt*(gain>0?1+boost:1))
        const boat=boats[player.boat]
        const reach=boat?Math.max(0,1-(boat.size+.25)/this.distance):.87
        this.float.lerpVectors(this.target, this.origin, reach * this.progress)
        const side = Math.sin(phase) * this.force * (1 - this.progress) * 0.87
        this.float.x += side * Math.cos(player.yaw)
        this.float.z -= side * Math.sin(player.yaw)
        this.float.y = bob - 0.05 + Math.sin(phase * 4) * 0.055
        if (this.surge && this.time > this.nextSplash) {
          this.effect('splash')
          this.nextSplash = this.time + 1.25
        }
        if (this.progress === 1) {
          this.result = { id: this.fishId, length:this.length, weight:this.weight,
            best: this.length > player.journal[this.fishId].length }
          this.set('caught')
          this.holding = false
          this.effect('land')
        }
        break
      }
    }
  }
}
