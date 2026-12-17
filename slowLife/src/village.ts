import * as T from 'three'
import { Model,disposeGroup } from './shapes'
import { floorAt } from './data'
import { colors,rods,aura } from './market'
import { specimen } from './creature'
import { RodLight } from './rod'
import { boatHeight } from './fleet'
import type { Angler } from './online'

const wood=0x663d2b, gold=0xeab060, cream=0xffedc9, dark=0x312e31, skin=0xda9461
export const shops=['Quán lẩu','Chợ cá','Thợ Kim Hoàn','Đồ câu']
export const table={x:-10,z:30}
const stallX=(i:number)=>-12+i*4
function label(name:string,width:number){
  const c=document.createElement('canvas')
  c.width=640;c.height=128
  const ctx=c.getContext('2d')!
  ctx.fillStyle='#123b34'
  ctx.beginPath();ctx.roundRect(2,2,636,124,30);ctx.fill()
  ctx.lineWidth=4;ctx.strokeStyle='#e1bb80';ctx.stroke()
  ctx.fillStyle='#ffedcb'
  ctx.textAlign='center';ctx.font='bold 68px Arial'
  ctx.fillText(name,320,86,590)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
  sprite.scale.set(width,width/5,1)
  return sprite
}

export class Avatar {
  root=new T.Group()
  private body=new T.Group()
  private legs:T.Mesh[]=[]
  private arms:T.Group[]=[]
  private pole=new T.Group()
  private glow=new RodLight(this.pole)
  private shaft=new T.Mesh(new T.CylinderGeometry(.009,.023,2.2),new T.MeshStandardMaterial())
  private cup=new Model().rod(cream,0,-.53,.02,.058,.034,.095).mesh()
  private line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:0xf5ebce,transparent:true,opacity:.6}))
  private tag?:T.Sprite
  private catch=new T.Group()
  private fish=-1
  private walking=0
  tip=new T.Vector3()
  constructor(public outfit:number,name=''){
    const shirt=colors[outfit]
    const torso=new Model().rod(shirt,0,1,0,.217,.174,.53)
    torso.oval(shirt,0,1.22,0,.262,.123,.17,0,0,1).rod(cream,0,1.28,0,.12,.14,.07)
    torso.rod(0x473930,0,.81,0,.183,.184,.073).box(gold,0,.81,-.175,.088,.048,.02)
    torso.oval(skin,0,1.49,-.021,.18,.213,.174,0,0,2).oval(0x382822,0,1.56,.04,.199,.184,.172,0,0,2)
    torso.rod(0xc39254,0,1.658,0,.323,.345,.038,0,0,0,24).rod(0xe1b979,0,1.72,0,.15,.211,.137)
    torso.rod(shirt,0,1.687,0,.199,.212,.047)
    torso.oval(0xc56e51,0,1.415,-.18,.038,.009,.009)
    for(const side of [-1,1]){
      torso.oval(dark,.071*side,1.51,-.18,.017,.026,.013,0,0,1)
      torso.oval(skin,.171*side,1.48,0,.031,.052,.036)
      torso.box(0x684c32,.134*side,1.1,-.15,.029,.388,.046)
      const leg=new Model().rod(0x364457,0,-.32,0,.095,.071,.68)
        .rod(wood,0,-.624,0,.089,.092,.25).oval(0x3e3028,0,-.703,-.05,.103,.086,.157,0,0,1).mesh()
      leg.position.set(side*.106,.76,0)
      this.legs.push(leg)
      const arm=new T.Group()
      arm.add(new Model().rod(shirt,0,-.135,0,.093,.074,.35).rod(skin,0,-.38,0,.063,.051,.25)
        .oval(skin,0,-.51,0,.063,.08,.061,0,0,1).mesh())
      arm.position.set(.238*side,1.2,0)
      this.arms.push(arm)
      this.body.add(leg,arm)
    }
    torso.box(0x92502d,0,1.04,.2,.34,.41,.165).box(0xb36a3d,0,1.13,.294,.35,.162,.047)
    this.body.add(torso.mesh(),this.pole)
    this.shaft.position.y=1
    this.pole.add(this.shaft)
    this.arms[1].add(this.cup)
    this.cup.visible=this.pole.visible=this.line.visible=false
    this.line.frustumCulled=false
    this.root.add(this.body,this.catch)
    if(name){
      this.tag=label(name,1.85)
      this.tag.position.y=2.12
      this.root.add(this.tag)
    }
  }
  addTo(scene:T.Scene){scene.add(this.root,this.line)}
  remove(){
    this.root.removeFromParent()
    this.line.removeFromParent()
    this.line.geometry.dispose()
    this.line.material.dispose()
    this.tag?.material.map?.dispose()
    this.tag?.material.dispose()
    disposeGroup(this.root)
  }
  update(a:Angler,t:number,dt:number,local:boolean){
    const pos=this.root.position
    const dist=Math.hypot(a.x-pos.x,a.z-pos.z)
    const lerp=local||dist>3?1:1-Math.exp(-dt*15)
    pos.x+=(a.x-pos.x)*lerp;pos.z+=(a.z-pos.z)*lerp
    const aboard=a.boat>=0
    pos.y=aboard?boatHeight(a.boat,t):floorAt(pos.x,pos.z)
    this.root.rotation.y=a.yaw
    const sit=aboard||a.seated||a.atTable, action=a.stage==='fight'||a.stage==='bite'||!!a.assist
    this.walking+=Math.min(.12,dist)*1.55
    const stride=dist>.006&&!sit?Math.sin(this.walking)*.58:0
    const lift=a.gesture?1.6+.46*Math.sin(t*6):0
    this.body.position.y=sit?-.29:Math.abs(stride)*.065
    this.body.rotation.x=action?.15+.05*Math.sin(t*8):0
    this.pole.visible=!a.atTable && (aboard?a.seated:a.z<26||a.stage!=='ready')
    this.legs.forEach((leg,i)=>{
      leg.rotation.x=sit?.98:stride*(i?1:-1)
      const stroke=a.boat<3 && Math.abs(a.speed)>.4 ? Math.sin(t*4.9+i)*.39:0
      this.arms[i].rotation.x=aboard&&!a.seated?1.05+stroke:i&&lift?lift:action||i&&this.pole.visible?1.28+.12*Math.sin(t*7):i? -stride:stride
    })
    this.cup.visible=!!lift
    this.pole.position.set(.24,1.05,-.43)
    this.pole.rotation.x=a.stage==='charge'?-.2:action?-.83+.1*Math.sin(t*11):-1.13
    this.shaft.material.color.set(rods[a.rod].color)
    this.shaft.material.emissive.set(aura(a.level))
    this.shaft.material.emissiveIntensity=1+.46*Math.sin(t*8)
    if(this.pole.visible) this.glow.update(a.level,t)
    this.pole.localToWorld(this.tip.set(0,2.1,0))
    this.line.visible=!local && ['cast','wait','fight','bite'].includes(a.stage)
    if(this.line.visible){
      const coords=this.line.geometry.attributes.position
      coords.setXYZ(0,this.tip.x,this.tip.y,this.tip.z)
      coords.setXYZ(1,a.fx,.06,a.fz)
      coords.needsUpdate=true
    }
    this.catch.visible=!local && a.stage==='fight'
    if(this.catch.visible){
      if(a.fish!==this.fish){
        disposeGroup(this.catch)
        this.fish=a.fish
        this.catch.add(specimen(a.fish).group)
      }
      this.catch.position.set(a.fx-pos.x,-pos.y+.55*Math.max(0,Math.sin(t*3))**4,a.fz-pos.z).applyAxisAngle(T.Object3D.DEFAULT_UP,-a.yaw)
      this.catch.rotation.y=t
    }
  }
}

export class Village {
  private root=new T.Group()
  private steam=new T.Group()
  private broth=new T.Group()
  private people=new Map<string,Avatar>()
  private light=new T.PointLight(0xffaa54,15,12)
  private marketLight=new T.PointLight(0xffd195,12,10)
  constructor(private scene:T.Scene){
    scene.add(this.root)
    const m=new Model(),bulbs=new Model()
    for(let i=0;i<4;i++){
      const x=stallX(i),z=35,color=[0xa74936,0x296760,0x904457,0x376078][i]
      const npc=new Avatar(i)
      npc.root.position.set(x,.48,z-.22)
      this.root.add(npc.root)
      const sign=label(shops[i],2.58)
      sign.position.set(x,2.69,z-1.86)
      this.root.add(sign)
      m.box(wood,x,1.75,z+1,3.75,2.75,.13).box(0xad693b,x,1,z-1,3.59,1,.63)
      m.box(0xe4b978,x,1.46,z-1,3.69,.12,.81)
      for(let j=0;j<12;j++) m.box(j%2?0x9f5d34:0xb16c3b,x-1.65+j*.3,1,z-1.32,.291,.93,.04)
      m.box(color,x,1.29,z-1.36,3.57,.26,.046)
      for(const side of [-1,1]){
        m.box(wood,x+side*1.68,1.82,z-.96,.12,2.87,.124)
        m.box(color,x,3.32,z+side*.74,3.95,.16,1.72,0,side*.42)
        bulbs.oval(0xffad4f,x+side*1.56,2.58,z-1.2,.136,.21,.136,0,0,1)
        for(let j=0;j<10;j++) m.rod(color,x-1.8+j*.4,3.43,z+side*.74,.052,.052,1.66,0,-side*1.15)
        for(let j=0;j<4;j++){
          const u=x+side*(.6+.23*j)
          if(i===3) m.rod(gold,u,1.96,z-.97,.016,.026,1.9,.15*side)
          else if(i===2) m.oval([0x30ebef,0xd974ff,0xffcb3d,0xaaef80][j],u,1.65,z-1,.107,.168,.097)
          else if(i===1) m.oval(0x839fad,u,1.58,z-1,.105,.09,.34,0,0,1).oval(dark,u,1.6,z-1.29,.025,.025,.033)
          else m.rod(0x34654a,u,1.71,z-1,.043,.093,.39)
        }
      }
    }
    for(let i=0;i<=18;i++){
      const x=-14+i
      m.box(i%2?0x927251:0x997954,x,.451,31.75,.991,.06,9)
      const h=4.6-1.1*Math.sin(i*Math.PI/18)
      bulbs.oval(i%3?0xffc266:0xff7645,x,h,28.2,.088,.129,.088)
    }
    m.tube(wood,.018,[[-14,4.7,28.2],[-5,3.6,28.2],[4,4.7,28.2]])
    for(const x of [-14,4]) m.rod(wood,x,2.55,28.2,.064,.1,4.45)
    const {x,z}=table
    this.light.position.set(x,3,z)
    m.rod(wood,x,.87,z,.24,.44,.79).rod(0xa7562a,x,1.19,z,1.06,1.06,.12)
    m.rod(dark,x,1.39,z,.45,.29,.32).rod(gold,x,1.55,z,.46,.46,.04).rod(0x403b39,x,1.574,z,.416,.416,.012)
    const pot=new Model().rod(0xde5722,x,1.585,z,.419,.419,.02)
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,dx=Math.cos(a),dz=Math.sin(a)
      m.rod(wood,x+dx*1.39,.66,z+dz*1.39,.235,.2,.47)
      m.rod(cream,x+dx*.79,1.32,z+dz*.79,.12,.079,.137)
      m.rod(0x673f26,x+dx*.76,1.37,z+dz*.76,.104,.104,.02)
      for(const side of [-1,1]) m.rod(0x623729,x+dx*.83+dz*(.16+side*.019),1.265,z+dz*.83-dx*(.16+side*.019),.009,.01,.33,0,Math.PI/2,a*-1+Math.PI/2)
      pot.oval(i%2?cream:0x88af41,x+dx*.27,1.6,z+dz*.27,.084,.05,.07)
      this.steam.add(new T.Mesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0xfffaea,transparent:true,opacity:.16,depthWrite:false})))
    }
    this.broth.add(pot.mesh())
    this.steam.position.set(x,1.6,z)
    m.box(wood,1,1.81,30,2.71,1.34,.16)
    for(const u of [0,2]) m.rod(wood,u,1.31,30,.082,.082,1.69)
    const board=label('Bảng xếp hạng',2.48)
    board.position.set(1,1.88,29.55)
    this.marketLight.position.set(-2.9,3.7,31.7)
    this.root.add(board,m.mesh(),bulbs.mesh(true),this.steam,this.broth,this.light,this.marketLight)
  }
  near(x:number,z:number){
    if(Math.hypot(x-1,z-30)<2) return 'Bảng xếp hạng'
    if(Math.hypot(x-table.x,z-table.z)<2.28) return 'Quây quần bên lẩu'
    return shops.find((_,i)=>Math.abs(x-stallX(i))<=2 && z>=31.75 && z<34)
  }
  clear(x:number,z:number){
    return !(x>-14 && x<2 && z>33.3 && z<36.5 || Math.abs(x-1)<1.65 && Math.abs(z-30)<.47 || Math.hypot(x-table.x,z-table.z)<1.17)
  }
  update(t:number,dt:number,place:number,self:Angler|undefined,peers:Angler[],hot:boolean,day:number){
    this.root.visible=place===0
    this.light.intensity=3+16*(1-day)
    this.marketLight.intensity=2+32*(1-day)
    this.steam.visible=this.broth.visible=hot
    this.steam.children.forEach((m,i)=>{
      const k=(t*.5+i*.13)%1
      m.position.set(.23*Math.sin(i+t),k*.92,.23*Math.cos(i+t))
      m.scale.setScalar(.05+.13*k)
      if(m instanceof T.Mesh) m.material.opacity=.24*(1-k)
    })
    const visible=peers.filter(a=>a.spot===place)
    if(self) visible.push(self)
    for(const [id,avatar] of this.people){
      if(!visible.some(a=>a.id===id && a.outfit===avatar.outfit)){
        avatar.remove()
        this.people.delete(id)
      }
    }
    for(const a of visible){
      let avatar=this.people.get(a.id)
      if(!avatar){
        avatar=new Avatar(a.outfit,a===self?'':a.name)
        avatar.addTo(this.scene)
        this.people.set(a.id,avatar)
      }
      avatar.update(a,t,dt,a===self)
    }
    return self?this.people.get(self.id)?.tip:undefined
  }
}
