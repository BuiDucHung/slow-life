import * as T from 'three'
import { Destinations } from './destinations'
import { WildCatch } from './creature'
import { Retreat } from './retreat'
import { equipment, places, requiredLevel, reward, species } from './collection'
import { Atmosphere } from './atmosphere'
import { LakeAudio } from './audio'
import { Cabin } from './cabin'
import { clamp, approach, fresh, initialSettings, inCabin, onDock, onPorch, floorAt, radius, loadProgress, write,
  type Settings } from './data'
import { EnvironmentController } from './environment'
import { Fishing, type Fx } from './fishing'
import { InputManager, type Action } from './input'
import { Landscape, nearPath } from './landscape'
import { Rod } from './rod'
import { boats, buyBoat, launchBoat, openWater, ownsBoat, Pilot } from './boating'
import { Fleet, boatHeight } from './fleet'
import { Online, type Angler, type Meal } from './online'
import { Village, shops, table } from './village'
import { keep, level, loot, take } from './market'

export type Screen = 'menu' | 'playing' | 'pause' | 'journal' | 'catch' | 'settings' | 'credits' | 'reset' | 'rest' | 'travel' | 'shop' | 'camp' | 'social' | 'meal' | 'boats'
export class Game {
  private scene = new T.Scene()
  camera = new T.PerspectiveCamera(62,1,.035,390)
  private renderer:T.WebGLRenderer
  private atmosphere:Atmosphere
  private cabin:Cabin
  private landscape:Landscape
  private rod:Rod
  private village:Village
  private fleet:Fleet
  private tip?:T.Vector3
  private nextSync=0
  private joined=''
  private gestureUntil=0
  private sprayUntil=-1
  get spray(){return this.time<this.sprayUntil}
  shopTab=0
  socialTab=0
  drops:string[]=[]
  online=new Online(text=>{if(this.screen==='playing') this.notify(text);this.redraw()},()=>{
    this.player.coins+=25
    this.player.gems[0]++
    this.notify('Hỗ trợ thành công · +25 xu và 1 kim cương xanh')
    this.commit()
  },a=>this.celebrate(a))
  private destination:Destinations
  private animal:WildCatch
  private retreat:Retreat
  private fallStart=new T.Vector3()
  private landing=new T.Vector3()
  private wetTime=-5
  private nextAuto=0
  touchBrace=false
  get wet(){return this.time-this.wetTime<3.5}
  get automatic(){return this.settings.autoFish && this.seated && !this.player.adventure}
  audio = new LakeAudio()
  env = new EnvironmentController()
  input:InputManager
  fish = new Fishing(fx=>this.effect(fx),msg=>this.notify(msg))
  settings = initialSettings()
  save = loadProgress()
  player = this.save ? structuredClone(this.save) : fresh()
  screen:Screen = 'menu'
  private previous:Screen = 'menu'
  started = false
  interaction = ''
  notice = ''
  private noticeUntil = 0
  seated = false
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
    this.destination=new Destinations(this.scene)
    this.animal=new WildCatch(this.scene)
    this.retreat=new Retreat(this.scene)
    this.village=new Village(this.scene)
    this.fleet=new Fleet(this.scene)
    this.setPlace()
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
        if(this.started && this.liveWeather) this.env.service.refresh()
        if(this.started && !this.muted) this.audio.enable()
      }
    })
    window.setInterval(()=>{
      if(this.started && !document.hidden && this.liveWeather) this.env.service.refresh()
    },30000)
    requestAnimationFrame(this.animate)
  }
  get shake(){return [0,.45,1,1.55][this.settings.shake]??1}
  get pot(){return this.online.active?this.online.pot:this.player.pot}
  get aboard(){return this.player.boat>=0}
  get driving(){return this.aboard && !this.seated}
  private boatView=true
  toggleBoatView(){
    this.boatView=!this.boatView
    this.redraw()
  }
  private yardCamera?:T.PerspectiveCamera
  private nextWake=0
  private nextWarning=0
  boatChoice=0
  boatNotice=''
  pilot=new Pilot()
  get third(){
    return (this.aboard?this.boatView:this.settings.thirdPerson) && !inCabin(this.player.x,this.player.z) && this.fish.stage!=='fall'
  }
  chooseBoat(id:number){
    if(!boats[id]) return
    this.boatChoice=id
    this.boatNotice=''
    this.redraw()
  }
  purchaseBoat(){
    if(this.screen!=='boats'||!buyBoat(this.player,this.boatChoice)) return
    this.boatNotice='Đã mua '+boats[this.boatChoice].name
    this.audio.effect('land')
    this.commit()
  }
  launch(){
    const p=this.player
    if(this.screen!=='boats' || this.fish.stage!=='ready' || this.aboard) return
    if(!launchBoat(p,this.boatChoice,this.online.peers.filter(a=>a.spot===p.place))){
      this.boatNotice='Chưa có chỗ trống ở bến'
      return
    }
    this.pilot.stop()
    this.boatView=true
    this.seated=false
    this.velocity.set(0,0)
    this.elevation=this.verticalSpeed=0
    this.open('playing')
    this.camera.position.set(p.x,2.98,p.z+4.6)
    this.fish.aim(p)
    this.audio.effect('splash')
    this.commit()
  }
  returnToDock(){
    if(!this.aboard || this.fish.stage!=='ready') return
    const p=this.player
    this.dock(p.place)
    p.yaw=0
    p.pitch=-.12
    this.open('playing')
    this.camera.position.set(p.x,2.24,p.z)
    this.fish.aim(p)
    this.notify('Đã về bến · T để chọn thuyền')
    this.commit()
  }
  private anchor(){
    this.pilot.stop()
    this.seated=!this.seated
    const p=this.player
    if(!this.seated) p.yaw=p.heading
    p.pitch=this.seated?-.14:-.19
    this.nextAuto=this.time+1.7
    this.fish.aim(p,this.seated)
    this.audio.effect('clink')
    this.commit()
  }
  private drive(dt:number,look:number){
    const input=this.input,p=this.player
    const throttle=input.axis('KeyW','KeyS')-input.stick.y
    const right=input.axis('KeyD','KeyA')+input.stick.x
    if(!this.pilot.steer(p,dt,throttle,right,look) && this.time>this.nextWarning){
      this.notify('Gần vật cản · Lùi hoặc đổi hướng')
      this.nextWarning=this.time+3
    }
    if(Math.abs(this.pilot.speed)>.35 && this.time>=this.nextWake){
      const d=boats[p.boat].size*Math.sign(this.pilot.speed)
      const wake=new T.Vector3(p.x+Math.sin(p.heading)*d,0,p.z+Math.cos(p.heading)*d)
      this.atmosphere.ripple(wake,this.time,.61)
      this.nextWake=this.time+.23
    }
  }
  get call(){
    const p=this.player
    return this.online.peers.find(a=>a.help && a.spot===p.place && Math.hypot(a.x-p.x,a.z-p.z)<9)
  }
  commit(){
    this.persist()
    this.redraw()
  }
  goVillage(){
    if(this.fish.stage!=='ready') return
    if(!this.started) this.start(!!this.save,this.input.touch)
    if(this.player.place!==0) this.travel(0,this.player.adventure)
    this.disembark()
    this.velocity.set(0,0)
    Object.assign(this.player,{x:-5.45,z:27.36,yaw:Math.PI-.055,pitch:-.03})
    this.camera.position.set(-5.45,2.07,27.36)
    this.open('playing')
    this.notify('Làng ven hồ · Đến gần quầy để trò chuyện')
    this.commit()
  }
  sitDown(){
    this.goVillage()
    this.open('meal')
  }
  private celebrate(action:Meal){
    if(action==='eat' || action==='toast'){
      this.online.gesture=action
      this.gestureUntil=this.time+1.7
      this.audio.effect(action==='eat'?'sip':'clink')
      if(action==='eat') this.player.meals++
    }
    if(action==='cook') this.audio.effect('land')
    this.commit()
  }
  meal(action:Meal,id=-1){
    if(this.screen!=='meal') return
    const pot=this.pot,p=this.player
    if(action==='fish' && (!species[id] || species[id].rank>3 || !p.journal[id].kept)) return
    if(action==='veg' && p.adventure && p.coins<5) return
    if(action==='cook' && (!pot.fish||!pot.veg) || action==='eat' && !pot.bowls) return
    if(this.online.active){
      if(!this.online.send('meal',{action})) return
    }else{
      if(action==='fish') pot.fish++
      if(action==='veg') pot.veg++
      if(action==='cook'){pot.fish--;pot.veg--;pot.bowls+=10}
      if(action==='eat') pot.bowls--
      this.celebrate(action)
    }
    if(action==='fish') take(p,id)
    if(action==='veg' && p.adventure) p.coins-=5
    this.commit()
  }
  private avatar():Angler{
    const o=this.online,p=this.player,f=this.fish,atTable=this.screen==='meal'
    const chair=this.seated&&!this.aboard
    let x=chair?-.94:p.x,z=chair?17.78:p.z,yaw=this.driving?p.heading:p.yaw
    if(atTable){
      const angle=Math.max(0,o.players.findIndex(a=>a.id===o.id))*Math.PI/5+Math.PI
      x=table.x+Math.sin(angle)*1.39
      z=table.z+Math.cos(angle)*1.39
      yaw=angle
    }
    return {id:o.id||'local',name:o.name,x,z,yaw,spot:p.place,level:level(p),outfit:p.outfit,rod:p.rod,
      boat:p.boat,heading:p.heading,speed:this.pilot.speed,
      stage:f.stage,fish:f.fishId,fx:f.float.x,fz:f.float.z,seated:this.seated,atTable,gesture:o.gesture,help:o.help,assist:o.assist}
  }
  private sync(dt:number,ms:number){
    const o=this.online,f=this.fish,p=this.player,t=this.time
    if(f.stage!=='fight') o.help=false
    if(f.stage!=='ready' || o.assist && o.assist!==this.call?.id) o.assist=''
    if(this.time>=this.gestureUntil) o.gesture=''
    const peers=o.peers
    if(this.joined!==o.id && (!o.id||o.players.some(a=>a.id===o.id))){
      this.joined=o.id
      if(f.stage==='ready' && !this.seated && onDock(p.x,p.z) && peers.some(a=>a.spot===p.place && Math.hypot(a.x-p.x,a.z-p.z)<.5)){
        this.dock(p.place)
      }
    }
    f.helpers=o.help?peers.filter(a=>a.assist===o.id && a.spot===p.place && Math.hypot(a.x-p.x,a.z-p.z)<9).length:0
    const self=this.avatar()
    if(o.active && ms>this.nextSync){
      o.send('state',self)
      this.nextSync=ms+105
    }
    const yard=this.screen==='boats'
    const visible=this.started && !yard && (this.third||self.atTable)
    if(yard){
      const id=this.boatChoice,range=boats[id].size*2.13
      this.fleet.update([{id:'demo',x:0,z:4,heading:1.05+t*.21,boat:id,speed:0}],t,dt,'demo',true)
      this.camera.position.set(0,range*.51+.22,4+range)
      this.camera.lookAt(0,.19,4)
      this.camera.setViewOffset(innerWidth,innerHeight,-Math.min(innerWidth*.235,248),0,innerWidth,innerHeight)
    }else{
      const crew=this.started?[self,...peers].filter(a=>a.spot===p.place && a.boat>=0):[]
      this.fleet.update(crew,t,dt,self.id)
    }
    const nearby=yard?[]:peers.filter(a=>visible||Math.hypot(a.x-self.x,a.z-self.z)>.43)
    this.tip=this.village.update(this.time,dt,p.place,visible?self:undefined,nearby,!!this.pot.bowls,this.env.daylight)
    if(self.atTable){
      this.camera.position.set(table.x+1.3,3.05,table.z+3.02)
      this.camera.lookAt(table.x-1.17,1.49,table.z+.27)
    }
  }
  private pulse(amount:number,duration:number){
    const power=clamp(amount*this.shake)
    if(!power) return
    try{
      if(this.input.touch) navigator.vibrate?.(Math.round(duration*power))
      const pad=navigator.getGamepads?.().find(p=>p?.vibrationActuator)
      pad?.vibrationActuator?.playEffect?.('dual-rumble',{duration,strongMagnitude:power,weakMagnitude:power*.63}).catch(()=>{})
    }catch{ /* Vibration is optional on embedded pages. */ }
  }
  private setPlace() {
    const place=this.player.place
    this.landscape.change(place)
    this.cabin.place=place
    this.destination.change(place)
    this.retreat.reset()
    this.renderer.shadowMap.needsUpdate=true
  }
  private get usesPreset(){return this.player.place!==0 && this.settings.mode==='dalat'}
  private get liveWeather(){return !this.usesPreset && this.settings.mode!=='creative'}
  private disembark(){
    this.player.boat=-1
    this.pilot.stop()
    this.seated=false
  }
  private dock(place:number){
    this.disembark()
    const peers=this.online.peers.filter(a=>a.spot===place)
    for(const z of [16.2,15.1,19.7,20.9]) for(const x of [0,-1,1]){
      if(peers.every(a=>Math.hypot(a.x-x,a.z-z)>.8)){
        Object.assign(this.player,{x,z})
        return
      }
    }
    Object.assign(this.player,{x:0,z:22})
  }
  travel(place:number,adventure:boolean) {
    if(this.fish.stage!=='ready') return
    const p=this.player
    if(!places[place] || adventure && level(p)<requiredLevel(place)) return
    if(adventure && !p.unlocked.includes(place)){
      if(p.coins<places[place].cost) return
      p.coins-=places[place].cost
      p.unlocked.push(place)
    }
    p.adventure=adventure
    p.bigBait=false
    this.dock(place)
    Object.assign(p,{pitch:-.12,yaw:0,place})
    this.started=true
    this.persist()
    this.start(true,this.input.touch)
  }
  actionBait(){
    if(this.player.adventure && !this.player.bait) return
    this.player.bigBait=!this.player.bigBait
    this.persist()
    this.redraw()
  }
  buy(i:number) {
    const p=this.player, cost=equipment[i]?.price ?? 12
    if(!p.adventure || p.gear.includes(i) || p.coins<cost) return
    p.coins-=cost
    if(i===equipment.length){ p.bait+=5; p.bigBait=true }
    else p.gear.push(i)
    this.persist()
    this.redraw()
  }
  get campLit(){return this.retreat.lit}
  lightCamp(){this.retreat.lit=!this.retreat.lit;this.redraw()}
  cook(id:number){
    const p=this.player
    if(!p.journal[id]?.kept || species[id].rank>=4) return
    take(p,id)
    p.grilled++
    this.retreat.cook()
    this.persist()
    this.open('playing')
    this.notify('Đang nướng '+species[id].name.toLowerCase()+' bên lửa trại')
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
    if(patch.mode) void this.env.service.change(this.usesPreset?'creative':patch.mode)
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
    this.player=resume && this.save ? structuredClone(this.save) : {...fresh(),adventure:true}
    this.started=true
    this.setPlace()
    this.fish.reset()
    this.nextAuto=0
    this.touchBrace=false
    this.wetTime=-5
    const p=this.player
    if(this.aboard && (!ownsBoat(p,p.boat)||!openWater(p.place,p.x,p.z,boats[p.boat].size))) this.dock(p.place)
    this.seated=this.aboard
    this.nextAuto=this.time+1.7
    this.pilot.stop()
    this.velocity.set(0,0)
    this.notice=''
    this.elevation=this.verticalSpeed=0
    this.camera.position.set(this.player.x,2.24,this.player.z)
    this.camera.fov=62
    this.camera.updateProjectionMatrix()
    this.fish.aim(this.player,this.seated)
    this.persist()
    void this.env.service.change(this.usesPreset?'creative':this.settings.mode)
    this.open('playing')
  }
  private persist() {
    if(this.started && this.online.active && this.save?.coins!==this.player.coins) this.online.send('coins',{coins:this.player.coins})
    if(!this.started) return
    this.save=structuredClone(this.player)
    this.storageOK=write('progress',this.save)
  }
  open(screen:Screen) {
    if(this.screen==='boats' && this.yardCamera){
      this.camera.position.copy(this.yardCamera.position)
      this.camera.quaternion.copy(this.yardCamera.quaternion)
      this.camera.clearViewOffset()
      this.camera.aspect=innerWidth/innerHeight
      this.camera.updateProjectionMatrix()
      this.yardCamera=undefined
    }
    if(screen==='boats'){
      if(!this.started||this.fish.stage!=='ready') return
      this.yardCamera=this.camera.clone(false)
      if(this.aboard) this.boatChoice=this.player.boat
      this.boatNotice=''
      if(this.screen!=='shop') this.previous=this.screen
      this.pilot.stop()
    }
    if(screen==='social' || screen==='settings' || screen==='credits' || screen==='reset' || screen==='travel' || screen==='shop') this.previous=this.screen
    if(screen!=='playing') {
      if(this.fish.stage==='charge') this.fish.reset()
      this.fish.holding=false
      this.touchBrace=false
      this.persist()
    }
    if(screen==='menu'){
      this.online.leave()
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
      case 'camp':
      case 'meal':
      case 'rest': this.open('playing'); break
      case 'boats':
      case 'social':
      case 'travel':
      case 'shop':
      case 'settings':
      case 'credits':
      case 'reset': this.open(this.previous); break
    }
  }
  action(action:Action) {
    if(action==='pause') { this.back(); return }
    if(action==='boats' && this.screen==='boats') { this.back(); return }
    if(action==='journal' && this.screen==='journal') { this.back(); return }
    if(this.screen!=='playing') return
    if(this.fish.stage==='fall') return
    switch(action) {
      case 'view':
        if(this.aboard) this.toggleBoatView()
        else this.configure({thirdPerson:!this.settings.thirdPerson})
        break
      case 'boats': this.open('boats'); break
      case 'dock': this.returnToDock(); break
      case 'social': this.socialTab=0;this.open('social');break
      case 'village':
        if(this.fish.stage==='ready') this.goVillage()
        else this.notify('Thu dây trước khi về làng')
        break
      case 'help': {
        const o=this.online
        if(!o.active) return this.notify('Nhấn N để vào phòng câu chung')
        if(this.fish.stage==='fight'){
          o.help=!o.help
          if(o.help) o.send('chat',{text:'Cần người phụ kéo cá ở '+places[this.player.place].name+'!'})
        }else if(this.fish.stage==='ready' && this.call){
          o.assist=o.assist?'':this.call.id
          this.notify(o.assist?'Đang phụ kéo cá · G để dừng':'Đã dừng hỗ trợ')
        }
        break
      }
      case 'sip':
        if(this.seated && ['ready','wait'].includes(this.fish.stage)) this.retreat.sip()
        else this.notify('Ngồi trên ghế để uống khi đang chờ cá')
        break
      case 'travel':
      case 'shop':
        this.shopTab=0
        if(this.fish.stage==='ready') this.open(action)
        else this.notify('Thu dây trước khi đổi điểm câu hoặc trang bị')
        break
      case 'bait':
        if(this.fish.stage!=='ready') return
        if(this.player.adventure && !this.player.bait){ this.open('shop'); return }
        this.actionBait()
        break
      case 'press':
        if(this.player.adventure && level(this.player)<requiredLevel(this.player.place)){
          return this.notify('Trang bị cần +'+requiredLevel(this.player.place)+' trở lên để câu tại đây')
        }
        this.notice=''
        if(this.driving) this.anchor()
        this.fish.press(this.seated)
        break
      case 'release': this.fish.release(this.player,this.tip??this.rod.tipWorld(),this.seated); break
      case 'cancel':
        if(this.automatic) this.configure({autoFish:false})
        this.fish.cancel()
        break
      case 'journal': this.open('journal'); break
      case 'hud': this.configure({hud:!this.settings.hud}); break
      case 'jump':
        if(this.driving) this.anchor()
        else if(!this.aboard && !this.seated && this.elevation===0 && this.fish.stage==='ready') this.verticalSpeed=3.8
        break
      case 'interact': this.interact(); break
    }
  }
  private interact() {
    if(this.fish.stage!=='ready') return
    if(this.aboard) return this.anchor()
    if(!this.interaction) return
    this.audio.effect('tick')
    const p=this.player
    switch(this.interaction){
      case 'Bến thuyền': this.open('boats'); break
      case 'Thợ Kim Hoàn':
      case 'Chợ cá':
      case 'Đồ câu':
        this.shopTab=[0,2,3,1][shops.indexOf(this.interaction)]
        this.open('shop')
        break
      case 'Quán lẩu':
      case 'Quây quần bên lẩu': this.open('meal'); break
      case 'Bảng xếp hạng': this.socialTab=1; this.open('social'); break
      case 'Lửa trại': this.open('camp'); break
      case 'Ngồi ngắm hồ':
        this.seated=true
        this.nextAuto=this.time+1.7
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
    const f=this.fish
    this.audio.effect(fx,f.float.clone().project(this.camera).x||0)
    if(fx==='nibble'){
      this.atmosphere.ripple(f.float,this.time,.59)
      this.pulse(.21,62)
    }
    if(fx==='bite') this.pulse(.35+f.impact,215)
    if(fx==='splash' && f.stage==='fight'){
      this.pulse(.15+f.impact,104)
      if(f.progress>.64 && f.weight>4) this.sprayUntil=this.time+.72
    }
    if(fx==='bite' || fx==='splash') this.atmosphere.ripple(this.fish.float,this.time,fx==='bite'?1.4:1)
    if(fx==='fall') this.atmosphere.ripple(this.landing,this.time,3)
    if(fx==='return'){
      this.seated=this.aboard
      this.wetTime=this.time
      this.camera.position.set(this.player.x,this.aboard?1.34:floorAt(this.player.x,this.player.z)+1.63,this.player.z)
      this.persist()
    }
    if(fx==='land') {
      const result=this.fish.result!
      const record=this.player.journal[result.id]
      record.count++
      record.length=Math.max(record.length,result.length)
      record.weight=Math.max(record.weight,result.weight)
      this.drops=loot(this.player,result.id)
      if(this.player.adventure){
        this.player.coins+=reward(result.id)
        this.online.send('catch',{kg:result.weight,rank:species[result.id].rank,coins:this.player.coins})
      }
      if(this.automatic){
        const label=species[result.id].name+' · '+result.weight.toLocaleString('vi-VN')+' kg'
        this.fish.reset()
        this.persist()
        this.notify('Đã câu và thả '+label)
        this.nextAuto=this.time+3.5
      } else this.open('catch')
    }
  }
  resolve(keepFish:boolean) {
    if(!this.fish.result) return
    if(keepFish) keep(this.player,this.fish.result.id,this.player.adventure?this.fish.result.weight:0)
    else {
      this.audio.effect('splash')
      this.atmosphere.ripple(this.fish.float,this.time,1.3)
    }
    this.fish.reset()
    this.persist()
    this.open('playing')
    this.notify(keepFish ? 'Đã giữ cá và ghi vào sổ' : 'Đã thả cá về hồ và ghi vào sổ')
  }
  private autoPilot(){
    const f=this.fish
    if(!this.automatic || this.time<this.nextAuto) return
    if(f.stage==='ready'){
      if(this.aboard){
        f.power=.83
        for(let i=0;i<12;i++){
          f.aim(this.player,true)
          if(f.valid) break
          this.player.yaw+=Math.PI/6
        }
      }else this.player.yaw=0
      this.player.pitch=-.12
      f.press(true)
    }else if(f.stage==='charge' && f.power>.83){
      if(!this.aboard) this.player.yaw=0
      f.release(this.player,this.tip??this.rod.tipWorld(),true)
    }else if(f.stage==='bite' && f.time>.37) f.press(true)
    else if(f.stage==='fight') f.holding=f.tension<.38 || (f.holding && f.tension<.64)
  }
  private tumble(){
    const f=this.fish,p=this.player,t=f.time,cam=this.camera
    const blend=(start:number,end:number)=>T.MathUtils.smoothstep(t,start,end)
    const home=new T.Vector3(p.x,this.aboard?1.34:floorAt(p.x,p.z)+1.63,p.z)
    if(t===0){
      this.fallStart.copy(cam.position)
      this.landing.copy(f.target)
      this.landing.y=0
    }
    // Accelerate towards the water, submerge, swim back and climb onto the dock.
    cam.position.lerpVectors(this.fallStart,this.landing,blend(0,1.36))
    cam.position.y=this.fallStart.y*(1-blend(.26,.97))-1.46*blend(.84,1.43)+1.78*blend(2.81,3.34)
    cam.position.y+=Math.sin(t*11)*.066
    cam.position.lerp(home,blend(3.34,5.1))
    cam.rotation.set(-.55*Math.sin(Math.min(1,t)*Math.PI)+p.pitch*blend(3.35,5),p.yaw,
      Math.sin(t*5)*(.18-.18*blend(2.91,5)),'YXZ')
  }
  private free(x:number,z:number) {
    return this.cabin.canMove(x,z) && (this.player.place!==0 || this.village.clear(x,z)) &&
      !this.landscape.obstacles.some(o => (x-o.x)**2 + (z-o.z)**2 < o.r**2)
  }
  private move(dt:number) {
    const p=this.player, input=this.input
    const look=input.yaw*this.settings.sensitivity+input.axis('ArrowLeft','ArrowRight')*dt*1.65
    p.yaw+=look
    if(this.driving) this.drive(dt,look)
    p.pitch=clamp(p.pitch+input.pitch*this.settings.sensitivity+input.axis('ArrowUp','ArrowDown')*dt,-1.28,1.16)
    input.yaw=input.pitch=0
    const canMove = !this.aboard && !this.seated && this.fish.stage==='ready'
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
    const f=this.fish
    const dragged=f.stage==='fight' && f.heavy
    const slide=dragged ? (1-f.balance)*1.14+.18*f.tension:0
    const chair=this.seated && !this.aboard
    const x=chair?-.94:p.x,z=chair?17.78:p.z
    const height=this.aboard?boatHeight(p.boat,this.time)+1.26:floorAt(x,z)+(chair&&!dragged?1.14:1.63)+this.elevation
    const pos=this.camera.position
    const back=this.third?(this.aboard?4.85:3.45):0
    const dock=onDock(x,z), shoulder=dock?back*.22:0
    const viewY=dock?Math.min(3.04,height+back*.25):height+back*(this.aboard?.42:.38)
    const viewZ=z+cos*(back-slide)-sin*shoulder
    const viewX=x+sin*(back-slide)+cos*shoulder
    const atStall=p.place===0 && x>-14 && x<2 && z<33.4
    pos.set(approach(pos.x,viewX,18,dt),approach(pos.y,viewY,12,dt),approach(pos.z,atStall?Math.min(32.75,viewZ):viewZ,18,dt))
    const force=f.impact*this.shake
    const shake=force*(Math.sin(this.time*28)*.014+Math.sin(this.time*47)*.006)
    this.camera.rotation.set(p.pitch-back*(dock?.034:.059)+shake-force*.019,p.yaw+shake*.41,shake*.65+slide*.034*this.shake,'YXZ')
    this.interaction=this.aboard?(this.driving?'Thả neo câu cá':'Nhổ neo lái tiếp'):
      !this.seated && onDock(x,z) && z<15.2?'Bến thuyền':
      (p.place===0 && this.village.near(p.x,p.z)) || this.cabin.interaction(p,this.seated)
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
    const climate=this.usesPreset ? {...this.settings,mode:'creative' as const,hour:places[p.place].hour,
      weather:p.place===4?'rain' as const:'sun' as const,wind:p.place===9?20:6} : this.settings
    this.env.update(climate,menu && this.screen!=='settings',dt)
    if(menu) {
      this.camera.fov=48
      this.camera.updateProjectionMatrix()
      this.camera.position.set(-14+Math.sin(t*.058)*1.1,3.05+Math.sin(t*.12)*.08,13.6+Math.cos(t*.058)*.54)
      this.camera.lookAt(11.5,2.58,24.4)
    } else if(playing){
      const wasFalling=f.stage==='fall'
      if(!wasFalling){
        this.move(dt)
        this.autoPilot()
        f.bracing=this.input.keys.has('Space') || this.touchBrace
      }
      f.update(dt,p,this.env,t,this.settings.falls,this.seated)
      if(f.stage==='fall') this.tumble()
      else if(wasFalling) this.move(dt)
      if(f.stage==='wait' && t>this.waitRipple){
        this.atmosphere.ripple(f.float,t,f.twitch ? .64 : .23)
        this.waitRipple=t+(f.twitch ? .38 : 1.69)
      }
      if(t-this.lastSave>5) {this.persist(); this.lastSave=t}
    }
    this.sync(dt,ms)
    const inside=this.screen!=='boats' && inCabin(p.x,p.z)
    this.rod.update(f,t,playing?dt:0,f.stage!=='fall' && !menu && this.screen!=='boats' && !inside && f.near && this.screen!=='rest' && (this.settings.hud || f.stage!=='ready'),this.env.wind,p,this.shake,this.tip)
    const day=this.env.daylight>.44
    if(!menu && day!==this.lastDay && !day) p.lamp=null
    this.lastDay=day
    this.cabin.update(p,this.env.daylight,t,dt,menu)
    this.landscape.update(t,this.env.wind,this.env.wetness,this.env.daylight)
    this.animal.update(f,this.camera,this.atmosphere)
    this.atmosphere.update(this.env,this.camera,t,!menu && inside,p.place)
    this.destination.update(t,this.env.daylight,v=>this.atmosphere.ripple(v,t,.24))
    this.retreat.update(playing?dt:0,t,p,this.settings,f,this.seated,this.camera,e=>this.audio.effect(e),this.third)
    const flip=!this.aboard && f.stage==='fall' && f.wasSeated ? clamp(f.time*2)*clamp((5-f.time)*2):0
    this.cabin.chair.rotation.x=-flip*1.3
    this.cabin.chair.position.z=17.8-flip*2.41
    const moving=playing && this.velocity.lengthSq()>.5 && !this.elevation
    const step=onDock(p.x,p.z)||onPorch(p.x,p.z) ? 'wood' : nearPath(p.x,p.z) ? 'stone' : 'grass'
    this.audio.update(this.env,this.muted ? 0 : this.settings.volume*(this.screen==='pause' ? .35 : 1),inside && !menu,
      Math.max(0,(radius(p.x,p.z)-1)*26),moving ? step : null,playing && f.stage==='fight' && f.holding,p.place,this.settings.radio,
      this.retreat.lit && Math.hypot(p.x+2.7,p.z-28)<5,this.seated,p.boat,playing?Math.abs(this.pilot.speed):0)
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
