import * as T from 'three'
import { Atmosphere } from './atmosphere'
import { LakeAudio } from './audio'
import { Cabin } from './cabin'
import { clamp, approach, fresh, initialSettings, inCabin, onDock, onPorch, floorAt, radius, read, write,
  type Progress, type Settings } from './data'
import { EnvironmentController } from './environment'
import { Fishing, type Fx } from './fishing'
import { InputManager, type Action } from './input'
import { Landscape, nearPath } from './landscape'
import { Rod } from './rod'

export type Screen = 'menu' | 'playing' | 'pause' | 'journal' | 'catch' | 'settings' | 'credits' | 'reset' | 'rest'
export class Game {
  private scene = new T.Scene()
  camera = new T.PerspectiveCamera(62,1,.035,390)
  private renderer:T.WebGLRenderer
  private atmosphere:Atmosphere
  private cabin:Cabin
  private landscape:Landscape
  private rod:Rod
  audio = new LakeAudio()
  env = new EnvironmentController()
  input:InputManager
  fish = new Fishing(fx=>this.effect(fx),msg=>this.notify(msg))
  settings = initialSettings()
  save = read<Progress | null>('progress',null)
  player = this.save ? structuredClone(this.save) : fresh()
  screen:Screen = 'menu'
  private previous:Screen = 'menu'
  started = false
  interaction = ''
  notice = ''
  private noticeUntil = 0
  private seated = false
  private elevation = 0
  private verticalSpeed = 0
  private velocity = new T.Vector2()
  private time = 0
  private lastFrame = 0
  private lastUI = 0
  private lastSave = 0
  private lastShadow = 0
  private lastPauseFrame = 0
  private restTime = 0
  private waitRipple = 0
  private lastDay = true
  ready = false
  storageOK = true
  muted = false
  constructor(canvas:HTMLCanvasElement, private redraw:()=>void) {
    this.renderer = new T.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'})
    this.renderer.toneMapping=T.ACESFilmicToneMapping
    this.renderer.toneMappingExposure=1.05
    this.renderer.shadowMap.type=T.PCFSoftShadowMap
    this.renderer.shadowMap.autoUpdate=false
    T.DefaultLoadingManager.onLoad=()=>{ this.ready=true; this.redraw() }
    this.atmosphere = new Atmosphere(this.scene)
    this.landscape = new Landscape(this.scene)
    this.cabin = new Cabin(this.scene)
    this.rod = new Rod(this.scene,this.camera)
    this.input = new InputManager(canvas,action=>this.action(action))
    this.quality()
    window.addEventListener('resize',()=>this.resize())
    matchMedia('(pointer:coarse) and (orientation:portrait)').addEventListener('change',e=>{
      if(e.matches && this.screen==='playing') this.open('pause')
    })
    window.addEventListener('pagehide',()=>this.persist())
    document.addEventListener('visibilitychange',()=>{
      this.lastFrame=0
      if(document.hidden){
        if(this.screen==='playing') this.open('pause')
        this.audio.suspend()
        this.persist()
      } else {
        if(this.started && this.settings.mode!=='creative') this.env.service.refresh()
        if(this.started && !this.muted) this.audio.enable()
      }
    })
    window.setInterval(()=>{
      if(this.started && !document.hidden && this.settings.mode!=='creative') this.env.service.refresh()
    },30000)
    requestAnimationFrame(this.animate)
  }
  private resize() {
    this.camera.aspect=innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(innerWidth,innerHeight,false)
  }
  private quality() {
    const q=this.settings.quality
    const ratio = {low:1,medium:1.25,high:1.7}[q]
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,ratio))
    this.renderer.shadowMap.enabled=q!=='low'
    this.renderer.shadowMap.needsUpdate=true
    this.atmosphere.setQuality(q)
    this.landscape.quality(q)
    this.resize()
  }
  configure(patch:Partial<Settings>) {
    Object.assign(this.settings,patch)
    if(patch.quality) this.quality()
    if(patch.mode) void this.env.service.change(patch.mode)
    if(patch.volume!==undefined) { this.audio.enable(); this.muted=false }
    write('settings',this.settings)
    this.redraw()
  }
  toggleMute() {
    this.muted=!this.muted
    if(!this.muted) this.audio.enable()
    this.redraw()
  }
  start(resume:boolean,touch:boolean) {
    this.audio.enable()
    this.input.touch=touch
    this.player=resume && this.save ? structuredClone(this.save) : fresh()
    this.started=true
    this.fish.reset()
    this.seated=false
    this.velocity.set(0,0)
    this.notice=''
    this.elevation=this.verticalSpeed=0
    this.camera.position.set(this.player.x,2.24,this.player.z)
    this.camera.fov=62
    this.camera.updateProjectionMatrix()
    this.fish.aim(this.player)
    this.persist()
    void this.env.service.change(this.settings.mode)
    this.open('playing')
  }
  private persist() {
    if(!this.started) return
    this.save=structuredClone(this.player)
    this.storageOK=write('progress',this.save)
  }
  open(screen:Screen) {
    if(screen==='settings' || screen==='credits' || screen==='reset') this.previous=this.screen
    if(screen!=='playing') {
      if(this.fish.stage==='charge') this.fish.reset()
      this.fish.holding=false
      this.persist()
    }
    if(screen==='menu'){
      this.started=false
      this.fish.reset()
      this.seated=false
    }
    this.screen=screen
    document.body.dataset.screen=screen
    this.input.setActive(screen==='playing')
    this.redraw()
  }
  back() {
    switch(this.screen){
      case 'playing': this.open('pause'); break
      case 'pause':
      case 'journal':
      case 'rest': this.open('playing'); break
      case 'settings':
      case 'credits':
      case 'reset': this.open(this.previous); break
    }
  }
  action(action:Action) {
    if(action==='pause') { this.back(); return }
    if(action==='journal' && this.screen==='journal') { this.back(); return }
    if(this.screen!=='playing') return
    switch(action) {
      case 'press': this.notice=''; this.fish.press(); break
      case 'release': this.fish.release(this.player,this.rod.tipWorld()); break
      case 'cancel': this.fish.cancel(); break
      case 'journal': this.open('journal'); break
      case 'hud': this.configure({hud:!this.settings.hud}); break
      case 'jump':
        if(!this.seated && this.elevation===0 && this.fish.stage==='ready') this.verticalSpeed=3.8
        break
      case 'interact': this.interact(); break
    }
  }
  private interact() {
    if(this.fish.stage!=='ready' || !this.interaction) return
    this.audio.effect('tick')
    const p=this.player
    switch(this.interaction){
      case 'Ngồi ngắm hồ':
        this.seated=true
        p.yaw=0
        p.pitch=-.065
        break
      case 'Đứng dậy': this.seated=false; break
      case 'Mở cửa':
      case 'Đóng cửa': p.door=!p.door; break
      case 'Bật đèn':
      case 'Tắt đèn': p.lamp=!this.cabin.lit; break
      case 'Nghỉ ngơi': this.restTime=this.time; this.open('rest'); break
    }
    this.persist()
  }
  private notify(text:string) {
    this.notice=text
    this.noticeUntil=this.time+3.2
  }
  private effect(fx:Fx) {
    this.audio.effect(fx)
    if(fx==='bite' || fx==='splash') this.atmosphere.ripple(this.fish.float,this.time,fx==='bite'?1.4:1)
    if(fx==='bite' && this.input.touch) navigator.vibrate?.([80,50,80])
    if(fx==='land') {
      const result=this.fish.result!
      const record=this.player.journal[result.id]
      record.count++
      record.length=Math.max(record.length,result.length)
      record.weight=Math.max(record.weight,result.weight)
      this.open('catch')
    }
  }
  resolve(keep:boolean) {
    if(!this.fish.result) return
    if(keep) this.player.journal[this.fish.result.id].kept++
    else {
      this.audio.effect('splash')
      this.atmosphere.ripple(this.fish.float,this.time,1.3)
    }
    this.fish.reset()
    this.persist()
    this.open('playing')
    this.notify(keep ? 'Đã giữ cá và ghi vào sổ' : 'Đã thả cá về hồ và ghi vào sổ')
  }
  private free(x:number,z:number) {
    return this.cabin.canMove(x,z) &&
      !this.landscape.obstacles.some(o => (x-o.x)**2 + (z-o.z)**2 < o.r**2)
  }
  private move(dt:number) {
    const p=this.player, input=this.input
    p.yaw+=input.yaw*this.settings.sensitivity+input.axis('ArrowLeft','ArrowRight')*dt*1.65
    p.pitch=clamp(p.pitch+input.pitch*this.settings.sensitivity+input.axis('ArrowUp','ArrowDown')*dt,-1.28,1.16)
    input.yaw=input.pitch=0
    const canMove = !this.seated && this.fish.stage==='ready'
    const speed=input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') ? 5.4 : 3.15
    const right=input.axis('KeyD','KeyA')+input.stick.x
    const forward=input.axis('KeyW','KeyS')-input.stick.y
    const scale=canMove ? speed / Math.max(1,Math.hypot(right,forward)) : 0
    const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw)
    this.velocity.x=approach(this.velocity.x,(right*cos-forward*sin)*scale,15,dt)
    this.velocity.y=approach(this.velocity.y,(-right*sin-forward*cos)*scale,15,dt)
    if(canMove){
      const x=p.x+this.velocity.x*dt,z=p.z+this.velocity.y*dt
      if(this.free(x,p.z)) p.x=x
      if(this.free(p.x,z)) p.z=z
    }
    this.verticalSpeed-=dt*10.8
    this.elevation=Math.max(0,this.elevation+this.verticalSpeed*dt)
    if(!this.elevation) this.verticalSpeed=0
    const x=this.seated ? -.94 : p.x,z=this.seated ? 17.78 : p.z
    const height=floorAt(x,z)+(this.seated ? 1.14 : 1.63)+this.elevation
    const pos=this.camera.position
    pos.set(approach(pos.x,x,25,dt),approach(pos.y,height,16,dt),approach(pos.z,z,25,dt))
    this.camera.rotation.set(p.pitch,p.yaw,0,'YXZ')
    this.interaction=this.cabin.interaction(p,this.seated)
  }
  private animate=(ms:number)=>{
    requestAnimationFrame(this.animate)
    if(document.hidden) return
    if(this.screen==='pause' || this.screen==='journal' || this.screen==='catch'){
      if(ms-this.lastPauseFrame<80) return
      this.lastPauseFrame=ms
    }
    const dt=this.lastFrame ? Math.min(.076,(ms-this.lastFrame)/1000) : .016
    this.lastFrame=ms
    const menu=!this.started
    const playing=this.screen==='playing'
    if(this.screen!=='pause' && this.screen!=='journal') this.time+=dt
    const t=this.time, p=this.player, f=this.fish
    if(this.notice && this.time>this.noticeUntil) this.notice=''
    if(this.screen==='rest' && t-this.restTime>7) this.back()
    this.env.update(this.settings,menu && this.screen!=='settings',dt)
    if(menu) {
      this.camera.fov=48
      this.camera.updateProjectionMatrix()
      this.camera.position.set(-14+Math.sin(t*.058)*1.1,3.05+Math.sin(t*.12)*.08,13.6+Math.cos(t*.058)*.54)
      this.camera.lookAt(11.5,2.58,24.4)
    } else if(playing){
      this.move(dt)
      f.update(dt,p,this.env,t)
      if(f.stage==='wait' && t>this.waitRipple){
        this.atmosphere.ripple(f.float,t,f.twitch ? .64 : .23)
        this.waitRipple=t+(f.twitch ? .38 : 1.69)
      }
      if(t-this.lastSave>5) {this.persist(); this.lastSave=t}
    }
    const inside=inCabin(p.x,p.z)
    this.rod.update(f,t,dt,!menu && !inside && f.near && this.screen!=='rest' && (this.settings.hud || f.stage!=='ready'),this.env.wind)
    const day=this.env.daylight>.44
    if(!menu && day!==this.lastDay && !day) p.lamp=null
    this.lastDay=day
    this.cabin.update(p,this.env.daylight,t,dt,menu)
    this.landscape.update(t,this.env.wind,this.env.wetness,this.env.daylight)
    this.atmosphere.update(this.env,this.camera,t,!menu && inside)
    const moving=playing && this.velocity.lengthSq()>.5 && !this.elevation
    const step=onDock(p.x,p.z)||onPorch(p.x,p.z) ? 'wood' : nearPath(p.x,p.z) ? 'stone' : 'grass'
    this.audio.update(this.env,this.muted ? 0 : this.settings.volume*(this.screen==='pause' ? .35 : 1),inside && !menu,
      Math.max(0,(radius(p.x,p.z)-1)*26),moving ? step : null,playing && f.stage==='fight' && f.holding)
    if(ms-this.lastShadow>190) {
      this.renderer.shadowMap.needsUpdate=true
      this.lastShadow=ms
    }
    this.renderer.render(this.scene,this.camera)
    if(ms-this.lastUI>(playing ? 45 : 300)) {
      this.lastUI=ms
      this.redraw()
    }
  }
}
