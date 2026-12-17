import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface, texture, random } from './landscape'
import { approach, inCabin, onDock, onPorch, ground, type Progress } from './data'

export class Cabin {
  chair=new T.Group()
  private door = new T.Group()
  private light = new T.PointLight(0xffad54,0,11,1.6)
  private hearth = new T.PointLight(0xff923c,4,7,1.6)
  private lantern = new T.PointLight(0xffbb62,0,4,1.65)
  private lamp = new T.MeshStandardMaterial({color:0xffe9b9,emissive:0xffaf4d})
  private fire = new T.MeshStandardMaterial({color:0xffb539,emissive:0xff7325,emissiveIntensity:2})
  private wood = surface(0xffefde,texture('wood'))
  private dark = surface(0x754d3b,texture('wood'))
  private trim = surface(0xc29162,texture('wood'))
  private roof = surface(0x364741)
  private metal = surface(0x393f3c)
  private staticParts = new Map<T.Material,T.BufferGeometry[]>()
  lit = true
  constructor(private scene:T.Scene) {
    this.house()
    this.dock()
    for(const [mat,parts] of this.staticParts) {
      const mesh=new T.Mesh(mergeGeometries(parts),mat)
      mesh.castShadow=mesh.receiveShadow=true
      this.scene.add(mesh)
      for(const g of parts) g.dispose()
    }
    this.staticParts.clear()
  }
  private part(geo:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,rz=0,rx=0,ry=0) {
    geo.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x,y,z)
    const group=this.staticParts.get(mat) || []
    group.push(geo.index ? geo.toNonIndexed() : geo)
    this.staticParts.set(mat,group)
  }
  private box(mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,rz=0,rx=0,ry=0) {
    const g=new T.BoxGeometry(w,h,d)
    if (mat instanceof T.MeshStandardMaterial && mat.map) {
      const uv=g.attributes.uv
      const offset=random()
      for(let i=0;i<uv.count;i++){
        const side=Math.floor(i/8)
        const a=side===0 ? d : w, b=side===1 ? d : h
        const u=uv.getX(i),v=uv.getY(i)
        if(b>a*1.6) uv.setXY(i,offset+v*b/3,u*a/2.8)
        else uv.setXY(i,offset+u*a/3,v*b/2.8)
      }
    }
    this.part(g,mat,x,y,z,rz,rx,ry)
  }
  private post(x:number,y:number,z:number,r:number,h:number,mat:T.Material) {
    this.part(new T.CylinderGeometry(r*.97,r,h,12),mat,x,y,z)
  }
  private lampAt(x:number,y:number,z:number) {
    this.post(x,y,z,.106,.31,this.lamp)
    this.post(x,y-.18,z,.143,.055,this.metal)
    this.part(new T.CylinderGeometry(.056,.175,.12,10),this.metal,x,y+.2,z)
    for(const a of [-.088,.088]) for(const b of [-.088,.088]) this.post(x+a,y,z+b,.011,.33,this.metal)
  }
  private house() {
    const stone=surface(0xb9b9ae,texture('rock',2,2))
    const glass = new T.MeshStandardMaterial({color:0x8fbdc0,roughness:.18,transparent:true,opacity:.24,depthWrite:false})
    const linen=surface(0xe8d3ad)
    const sage=surface(0x647555)
    this.box(stone,8,.36,32.4,8.1,.48,7.3)
    this.box(this.wood,8,.58,31.65,8.7,.24,9.1)
    this.box(this.wood,8,.5,26.92,2.6,.12,.54)
    this.box(this.wood,8,2.25,36,8.1,3.1,.16)
    this.box(this.dark,8,2.22,35.77,1.96,.095,.31)
    this.box(this.trim,8,1.31,35.68,1.96,.12,.55)
    for(const x of [7.18,8.82]) this.box(this.dark,x,.97,35.71,.115,.62,.115)
    const bindings=[sage,linen,this.dark,this.trim]
    for(let i=0;i<7;i++){
      const height=.25+.055*(i%3)
      this.box(bindings[i%4],7.23+i*.105,2.27+height/2,35.77,.097,height,.2)
    }
    this.lampAt(8.56,1.58,35.69)
    for(const side of [-1,1]){
      const x=8+side*4, mid=8+side*2.37
      this.box(this.wood,x,1.16,32.5,.17,.92,7)
      this.box(this.wood,x,3.47,32.5,.17,.66,7)
      for (const k of [-1,1]) {
        this.box(this.wood,x,2.38,32.5+k*2.32,.17,1.52,2.36)
        this.box(this.trim,x+side*.125,2.38,32.5+k*1.18,.14,1.84,.15)
        this.box(this.dark,x+side*.14,2.38+k*.81,32.5,.2,.16,2.62)
        this.box(this.dark,x+side*.155,2.38,32.5+k*1.55,.075,1.62,.51)
        for(let i=0;i<9;i++) this.box(this.trim,x+side*.2,1.68+i*.17,32.5+k*1.55,.057,.081,.43)
      }
      this.box(glass,x,2.38,32.5,.06,1.52,2.28)
      this.box(this.dark,x,2.38,32.5,.22,.075,2.4)
      this.box(this.dark,x,2.38,32.5,.21,1.62,.093)
      this.box(this.wood,x+side*.19,1.51,32.5,.49,.095,2.72)
      this.box(this.wood,mid,1.14,29,3.26,.88,.17)
      this.box(this.wood,mid,3.47,29,3.26,.67,.17)
      for(const k of [-1,1]) this.box(this.wood,mid+k*1.31,2.36,29,.65,1.56,.17)
      this.box(glass,mid,2.36,29,1.96,1.56,.045)
      for(const k of [-1,0,1]){
        this.box(this.dark,mid+k*.99,2.36,28.91,.09,1.76,.145)
        this.box(this.dark,mid,2.36+k*.8,28.91,2.08,.082,.145)
      }
      this.box(this.trim,mid,1.5,28.84,2.34,.1,.34)
      this.box(this.dark,x,2.25,27.42,.21,3.1,.21)
      this.box(this.dark,x,2.28,28.88,.2,3.14,.2)
      this.box(this.dark,x,2.22,36,.26,3.17,.27)
      this.box(this.trim,8+side*3,1.47,27.45,2.1,.105,.14)
      for(let i=0;i<7;i++) this.box(this.trim,8+side*(1.99+i*.29),1.05,27.45,.075,.81,.075)
      this.box(this.dark,8+side*1.83,1.12,27.45,.16,.96,.17)
      for(const z of [29,36]){
        for(let i=0;i<10;i++){
          const width=4*(1-(i+.5)/10)
          this.box(this.wood,8+side*width/2,3.9+i*.25,z,width+.05,.255,.18)
        }
      }
      const angle=-side*Math.atan(.625)
      this.box(this.roof,8+side*2.31,4.87,31.58,5.57,.19,9.91,angle)
      this.box(this.dark,8+side*2.31,4.79,26.6,5.58,.25,.22,angle)
      this.box(this.trim,8+side*2.31,4.95,26.47,5.58,.065,.11,angle)
      for(let i=0;i<26;i++) this.box(this.roof,8+side*2.31,4.99,26.7+i*.385,5.58,.062,.047,angle)
    }
    this.box(this.dark,8,3.73,27.42,8.5,.23,.22)
    this.box(this.dark,8,4.87,28.82,.16,2.73,.21)
    this.box(this.wood,8,3.46,29,1.53,.7,.18)
    this.box(stone,10.8,4.65,34.48,.86,4,.89)
    this.box(this.metal,10.8,6.67,34.48,1.03,.19,1.07)
    this.box(stone,10.8,1.64,34.55,1.93,1.91,1.11)
    this.box(this.metal,10.8,1.39,33.98,1.39,1.27,.09)
    this.box(this.fire,10.8,.98,33.92,.99,.17,.04)
    for(let i=0;i<9;i++){
      this.part(new T.ConeGeometry(.115,.32+.22*Math.sin(i*2.2),7),this.fire,10.38+i*.104,1.18,33.9,.22*Math.cos(i))
    }
    for(const k of [-1,1]) this.part(new T.CylinderGeometry(.085,.088,.98,9),this.dark,10.8,1.04,33.81,Math.PI*.5+k*.17)
    this.box(stone,10.8,.79,33.67,2.26,.14,.9)
    this.box(this.dark,10.8,2.62,34.48,2.3,.16,1.46)
    this.box(this.dark,5.68,.95,34.02,2.05,.46,3.26)
    this.box(linen,5.68,1.24,34.02,2,.29,3.18)
    this.box(sage,5.68,1.405,33.57,2.05,.15,2.29)
    this.box(linen,5.68,1.46,35.15,1.58,.21,.63)
    this.box(this.dark,5.63,1.39,35.69,2.09,1.38,.14)
    this.box(sage,8.32,.721,31.81,2.53,.026,3.2)
    for(const k of [-1,1]) this.box(linen,8.32+k*1.13,.74,31.81,.05,.013,3.16)
    this.door.position.set(7.26,.7,29)
    const panel=new T.Mesh(new T.BoxGeometry(1.48,2.42,.14),surface(0x86684d,texture('wood',.6,.95)))
    panel.position.set(.74,1.21,0)
    panel.castShadow=true
    this.door.add(panel)
    const brass=surface(0xdda959)
    for(const side of [-1,1]){
      const knob=new T.Mesh(new T.SphereGeometry(.065,12,8),brass)
      knob.position.set(1.29,1.02,side*.115)
      this.door.add(knob)
    }
    this.lampAt(9.01,2.65,28.68)
    this.lampAt(5.12,2.35,30.5)
    this.light.position.set(8.75,2.64,28.38)
    this.hearth.position.set(10.6,1.47,33.36)
    this.lantern.position.set(-1.66,1.68,14.1)
    this.scene.add(this.door,this.light,this.hearth,this.lantern)
  }
  private dock() {
    for(let i=0;i<46;i++) this.box(this.wood,0,.53,13.95+i*.3,3.65,.16,.295)
    const rope=surface(0xb69b74)
    for(const side of [-1,1]){
      this.box(this.dark,side*1.35,.31,20.66,.24,.31,13.85)
      for(let i=0;i<6;i++){
        const z=14.16+i*2.61
        this.post(1.66*side,.24,z,.125,2.28,this.trim)
        this.post(1.66*side,1.38,z,.138,.055,this.dark)
        for(let k=0;k<3;k++) this.post(1.66*side,1.15+.043*k,z,.139,.037,rope)
        if(i===5) continue
        const x=side*1.66
        const line=new T.CatmullRomCurve3([new T.Vector3(x,1.19,z),new T.Vector3(x,.92,z+1.3),new T.Vector3(x,1.19,z+2.61)])
        this.part(new T.TubeGeometry(line,12,.028,5,false),rope,0,0,0)
      }
    }
    this.lampAt(-1.66,1.61,14.16)
    const dockParts=this.staticParts
    this.staticParts=new Map()
    for(const x of [-1.34,-.55]) {
      for(const z of [17.48,18.18]) this.box(this.dark,x,.9,z,.09,.58,.09)
      this.box(this.trim,x,1.32,17.86,.14,.08,1.07)
      this.box(this.trim,x,1.55,18.26,.095,.91,.12,0,.24)
    }
    for(let i=0;i<6;i++) {
      this.box(this.wood,-.945,1.13,17.44+i*.14,.9,.064,.126)
      this.box(this.wood,-.945,1.26+i*.135,18.18+i*.032,.88,.119,.07,0,.24)
    }
    for(const [mat,parts] of this.staticParts){
      const mesh=new T.Mesh(mergeGeometries(parts).translate(.945,-.61,-17.8),mat)
      mesh.castShadow=mesh.receiveShadow=true
      this.chair.add(mesh)
    }
    this.staticParts=dockParts
    this.chair.position.set(-.945,.61,17.8)
    this.scene.add(this.chair)
    const bag=surface(0x49614d)
    this.box(bag,1.12,.815,17.2,.68,.4,.45)
    this.box(this.trim,1.12,1.03,17.2,.72,.08,.47)
    for(const x of [.93,1.32]) this.box(this.metal,x,.97,16.95,.082,.15,.048)
    this.post(1.2,.87,18.02,.26,.5,this.metal)
    this.post(1.2,1.125,18.02,.28,.035,bag)
  }
  place=0
  canMove(x:number,z:number) {
    if((this.place===2||this.place===9) && !onDock(x,z) && !(x>-4.41 && x<14 && z>26.2 && z<37.7)) return false
    if(Math.abs(x)>48 || Math.abs(z)>48 || (!onDock(x,z) && ground(x,z)<.12)) return false
    if(z<26.99 && z>13.8 && Math.abs(x)>1.37 && Math.abs(x)<2.02) return false
    if(x>-1.57 && x<-.32 && z>17.12 && z<18.73 || x>.55 && x<1.65 && z>16.74 && z<18.5) return false
    if(z>28.7 && z<36.29 && x>3.72 && x<12.28){
      if(z>35.67 || x<4.33 || x>11.67) return false
      if(z<29.32 && (this.door.rotation.y>-.99 || x<7.58 || x>8.46)) return false
      if(x<6.98 && z>32.11 || x>9.54 && z>33.56) return false
      if(this.door.rotation.y<-.5 && x<7.52 && x>6.96 && z<30.72) return false
    }
    if(onPorch(x,z) && z<27.73 && Math.abs(x-8)>1.55) return false
    return true
  }
  interaction(p:Progress,seated:boolean) {
    if(seated) return 'Đứng dậy'
    if(Math.hypot(p.x+.94,p.z-17.76)<1.95) return 'Ngồi ngắm hồ'
    if(Math.hypot(p.x+2.7,p.z-28)<1.92) return 'Lửa trại'
    if(Math.hypot(p.x-9.1,p.z-28.42)<1.07 && p.z<29) return this.lit ? 'Tắt đèn' : 'Bật đèn'
    if(Math.hypot(p.x-8,p.z-29)<1.97 && Math.abs(p.z-29)>.32) return p.door ? 'Đóng cửa' : 'Mở cửa'
    if(inCabin(p.x,p.z) && Math.hypot(p.x-5.68,p.z-33.65)<2.5) return 'Nghỉ ngơi'
    return ''
  }
  update(p:Progress,day:number,t:number,dt:number,menu:boolean) {
    this.door.rotation.y = approach(this.door.rotation.y,p.door ? -Math.PI*.5 : 0,7,dt)
    this.lit = menu || (p.lamp ?? day<.44)
    this.lamp.emissiveIntensity = this.lit ? 3 : 0
    this.light.intensity = this.lit ? 16 : 0
    this.lantern.intensity = this.lit ? 2.7 : 0
    this.hearth.intensity = 5.4 + Math.sin(t*9)*.55
    this.fire.emissiveIntensity = 1.7 + .58*Math.sin(t*12)+.3*Math.sin(t*24)
  }
}
