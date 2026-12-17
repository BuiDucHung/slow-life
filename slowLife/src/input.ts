export type Action = 'pause' | 'interact' | 'journal' | 'hud' | 'jump' | 'press' | 'release' | 'cancel' | 'sip' | 'travel' | 'shop' | 'bait' | 'village' | 'view' | 'social' | 'help' | 'boats' | 'dock'
export class InputManager {
  touch = matchMedia('(pointer:coarse)').matches
  keys = new Set<string>()
  stick = {x:0,y:0}
  yaw = 0
  pitch = 0
  private lookId = -1
  private lastX = 0
  private lastY = 0
  private wasLocked = false
  private active = false
  private mouseDown = false
  constructor(private canvas:HTMLCanvasElement,private action:(action:Action)=>void) {
    document.addEventListener('pointerlockchange',()=>{
      const locked = document.pointerLockElement===canvas
      if(this.active && this.wasLocked && !locked) this.action('pause')
      this.wasLocked=locked
    })
    document.addEventListener('mousemove',e=>{
      if(!this.active || this.touch || (!this.wasLocked && e.target!==this.canvas)) return
      this.look(e.movementX,e.movementY)
    })
    canvas.addEventListener('pointerdown',e=>{
      if(!this.active) return
      if(e.pointerType==='touch'){
        this.touch=true
        if(this.lookId===-1) {
          this.lookId=e.pointerId
          this.lastX=e.clientX
          this.lastY=e.clientY
          canvas.setPointerCapture(e.pointerId)
        }
      } else {
        this.touch=false
        if(!this.wasLocked) this.lock()
        if(e.button===0) { this.mouseDown=true; this.action('press') }
        if(e.button===2) this.action('cancel')
      }
    })
    canvas.addEventListener('pointermove',e=>{
      if(!this.active || e.pointerId!==this.lookId) return
      this.look((e.clientX-this.lastX)*1.84,(e.clientY-this.lastY)*1.84)
      this.lastX=e.clientX
      this.lastY=e.clientY
    })
    const release=(e:PointerEvent)=>{
      if(this.lookId===e.pointerId) this.lookId=-1
      if(e.pointerType==='mouse' && e.button===0 && this.mouseDown) {
        this.mouseDown=false
        if(this.active) this.action('release')
      }
    }
    window.addEventListener('pointerup',release)
    window.addEventListener('pointercancel',release)
    window.addEventListener('contextmenu',e=>e.preventDefault())
    window.addEventListener('keydown',e=>{
      if(e.repeat) return
      if(e.code==='Escape') { this.action('pause'); return }
      if(e.code==='Tab' && (this.active || document.body.dataset.screen==='journal')){
        e.preventDefault()
        this.action('journal')
        return
      }
      if(!this.active) return
      this.keys.add(e.code)
      if(e.code==='Space') { e.preventDefault(); this.action('jump') }
      if(e.code==='KeyC') this.action('sip')
      if(e.code==='KeyM') this.action('travel')
      if(e.code==='KeyB') this.action('shop')
      if(e.code==='KeyF') this.action('bait')
      if(e.code==='KeyE') this.action('interact')
      if(e.code==='KeyH') this.action('hud')
      if(e.code==='KeyL') this.action('village')
      if(e.code==='KeyV') this.action('view')
      if(e.code==='KeyT') this.action('boats')
      if(e.code==='KeyR') this.action('dock')
      if(e.code==='KeyN' || e.code==='Enter') this.action('social')
      if(e.code==='KeyG') this.action('help')
      if(e.code==='ArrowRight' || e.code==='ArrowLeft') e.preventDefault()
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.code))
    window.addEventListener('blur',()=>{
      this.clear()
      if(this.active) this.action('pause')
    })
  }
  private look(x:number,y:number) {
    if (Math.abs(x)<innerWidth*.45) this.yaw-=x*.002
    if (Math.abs(y)<innerHeight*.45) this.pitch-=y*.002
  }
  private lock() {
    if (this.touch || !this.canvas.requestPointerLock || document.pointerLockElement) return
    try { this.canvas.requestPointerLock()?.catch(()=>{}) } catch { /* Use movement over the canvas. */ }
  }
  private clear() {
    this.keys.clear()
    this.stick.x=this.stick.y=this.yaw=this.pitch=0
    this.lookId=-1
    this.mouseDown=false
  }
  setActive(active:boolean) {
    this.clear()
    this.active=active
    if(active) this.lock()
    else if (document.pointerLockElement===this.canvas) document.exitPointerLock()
  }
  axis(positive:string,negative:string) {
    return Number(this.keys.has(positive))-Number(this.keys.has(negative))
  }
}
