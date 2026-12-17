import * as T from 'three'
import { Model } from './shapes'
import { surface } from './landscape'
import { aura, colors, level, rods } from './market'
import type { Progress } from './data'
import type { Fishing } from './fishing'

// Trace the flexible rod with sparks, lightning or a winding golden crest.
export class RodLight {
  private trail=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({
    size:.021,transparent:true,depthWrite:false,blending:T.AdditiveBlending
  }))
  private coords=new T.BufferAttribute(new Float32Array(168*3),3)
  private point=new T.Vector3()
  constructor(parent:T.Group){
    this.trail.geometry.setAttribute('position',this.coords)
    this.trail.frustumCulled=false
    this.trail.visible=false
    parent.add(this.trail)
  }
  update(n:number,t:number,segments?:T.Mesh[]){
    this.trail.visible=n>=5
    if(!this.trail.visible) return
    const count=n<7?18:n<9?85:168
    this.trail.geometry.setDrawRange(0,count)
    this.trail.material.color.set(n>=9?0xffc059:0x97dbff)
    this.trail.material.opacity=.69+.26*Math.sin(t*6)
    for(let i=0;i<count;i++){
      const u=n<7?(i/count+t*.46)%1:i/count
      const j=u*17
      if(segments) this.point.lerpVectors(segments[Math.floor(j)].position,segments[Math.ceil(j)].position,j-Math.floor(j))
      else this.point.set(0,.05+2*u,0)
      const a=u*19+t*4
      const r=n<7?.06:n<9?.052*Math.sin(i*13+Math.floor(t*12)):.068+.024*Math.sin(2*a)
      this.coords.setXYZ(i,Math.cos(a)*r,this.point.y,this.point.z+Math.sin(a)*r)
    }
    this.coords.needsUpdate=true
  }
}

export class Rod {
  private second=new T.Group()
  private forearm=new T.Mesh(new T.CylinderGeometry(.055,.09,1,14),surface(0x41584e))
  private elbow=new T.Vector3(-.45,-.59,-.25)
  private wrist=new T.Vector3()
  private grip = new T.Group()
  private glow=new RodLight(this.grip)
  private segments: T.Mesh[] = []
  private line = new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({
    transparent:true,color:0xebf6eb,opacity:.75
  }))
  private bobber = new T.Group()
  private marker = new T.Mesh(new T.RingGeometry(.25,.28,40),
    new T.MeshBasicMaterial({color:0xffeac1,transparent:true,opacity:.84,side:T.DoubleSide}))
  private tip = new T.Vector3()
  private end = new T.Vector3()
  private bend = new T.Vector3()
  private up = new T.Vector3(0,1,0)
  private crank = new T.Group()
  private graphite=surface(0x2b373d)
  private sleeve=surface(0x41584e)
  constructor(scene:T.Scene,private camera:T.PerspectiveCamera) {
    const graphite = this.graphite
    const brass = surface(0xd8a960)
    const cork=surface(0xb98550)
    const skin=surface(0xc38760)
    const sleeve=this.sleeve
    const cylinder = (parent:T.Object3D,mat:T.Material,top:number,base:number,len:number,x:number,y:number,z:number,angle=0) => {
      const mesh=new T.Mesh(new T.CylinderGeometry(top,base,len,12),mat)
      mesh.rotation.z=angle
      mesh.position.set(x,y,z)
      parent.add(mesh)
      return mesh
    }
    cylinder(this.grip,cork,.029,.034,.52,0,.025,0)
    for(const y of [-.12,.14,.24]) cylinder(this.grip,brass,.033,.033,.019,0,y,0)
    cylinder(this.grip,graphite,.024,.028,.15,0,.31,0)
    const steel = new T.MeshStandardMaterial({color:0xa5aaa2,metalness:.25,roughness:.38})
    cylinder(this.grip,graphite,.013,.013,.12,0,.034,.05).rotation.x=Math.PI*.5
    cylinder(this.grip,steel,.039,.039,.078,-.02,.034,.11,Math.PI*.5)
    for(const side of [-1,1]){
      cylinder(this.grip,graphite,.055,.055,.012,-.02+side*.044,.034,.11,Math.PI*.5)
      cylinder(this.grip,brass,.042,.042,.009,-.02+side*.051,.034,.11,Math.PI*.5)
    }
    for(let i=0;i<9;i++) cylinder(this.grip,brass,.04,.04,.003,-.053+i*.008,.034,.11,Math.PI*.5)
    this.crank.position.set(-.08,.034,.11)
    this.grip.add(this.crank)
    cylinder(this.crank,brass,.006,.006,.075,0,.037,0)
    cylinder(this.crank,graphite,.013,.013,.045,-.019,.074,0,Math.PI*.5)
    const palm=new T.Mesh(new T.SphereGeometry(1,16,12),skin)
    palm.scale.set(.064,.102,.066)
    palm.position.set(.048,-.034,.017)
    this.grip.add(palm)
    for(let i=0;i<4;i++){
      const finger = new T.Mesh(new T.CapsuleGeometry(.021,.06,4,8),skin)
      finger.rotation.z=1.52
      finger.position.set(.006,.022-i*.038,-.027)
      this.grip.add(finger)
    }
    const thumb=new T.Mesh(new T.CapsuleGeometry(.024,.073,5,9),skin)
    thumb.position.set(.006,.019,.048)
    thumb.rotation.z=.83
    this.grip.add(thumb)
    cylinder(this.grip,sleeve,.087,.114,.44,.15,-.24,.08,.51)
    cylinder(this.grip,sleeve,.088,.088,.073,.062,-.096,.08,.51)
    for(let i=0;i<18;i++){
      const r=.0155-i*.00067
      const segment=cylinder(this.grip,graphite,r-.00067,r,.124,0,0,0)
      this.segments.push(segment)
      if(i%4===1){
        cylinder(segment,brass,r+.001,r+.001,.023,0,.042,0)
        const guide = new T.Mesh(new T.TorusGeometry(.018-i*.00068,.0026,5,14),steel)
        guide.position.set(0,.05,.032-i*.0011)
        guide.rotation.x=Math.PI/2
        segment.add(guide)
      }
    }
    const glove=new Model().oval(0xd89772,0,.018,0,.06,.083,.052,0,0,2)
    for(let i=0;i<4;i++) glove.oval(0xd89772,.043,.073-.031*i,-.027,.05,.018,.021,0,0,1)
    glove.oval(0xcf895e,.029,.052,.029,.045,.024,.026,.66,0,1)
    glove.oval(0x527569,-.04,-.038,.016,.068,.062,.064,0,0,1)
    this.second.add(glove.mesh())
    this.second.position.set(-.067,.187,.012)
    this.grip.add(this.second)
    this.camera.add(this.grip,this.forearm)
    this.forearm.layers.set(1)
    this.grip.traverse(object=>object.layers.set(1))
    this.camera.layers.enable(1)
    const red = new T.MeshStandardMaterial({color:0xff5032,emissive:0xde3517,emissiveIntensity:.62})
    const white = surface(0xfff6e6)
    cylinder(this.bobber,red,.046,.076,.155,0,.135,0)
    cylinder(this.bobber,white,.077,.035,.15,0,-.015,0)
    cylinder(this.bobber,red,.016,.016,.18,0,.253,0)
    cylinder(this.bobber,white,.022,.022,.037,0,.342,0)
    this.marker.rotation.x=-Math.PI/2
    this.line.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(3*25),3))
    this.line.frustumCulled=false
    this.line.layers.set(1)
    scene.add(this.line,this.marker,this.bobber,camera)
  }
  tipWorld() { return this.grip.localToWorld(this.tip.clone()) }
  update(f:Fishing,t:number,dt:number,visible:boolean,wind:number,p:Progress,shake:number,thirdTip?:T.Vector3) {
    this.graphite.color.set(rods[p.rod].color)
    this.graphite.emissive.set(aura(level(p)))
    this.graphite.emissiveIntensity=.6+.28*Math.sin(t*(level(p)>=7?13:3))
    this.forearm.material.color.set(colors[p.outfit])
    this.sleeve.color.copy(this.forearm.material.color)
    this.grip.visible=visible && !thirdTip
    this.forearm.visible=visible && !thirdTip && f.stage==='fight' && f.weight>=10
    this.marker.visible=visible && f.stage==='charge' && f.valid
    this.marker.position.copy(f.target)
    this.marker.position.y=.035
    this.bobber.visible=this.line.visible=visible && !['charge','ready','caught'].includes(f.stage)
    if (!visible) return
    const charge = f.stage==='charge' ? f.power : 0
    const cast = f.stage==='cast' ? Math.max(0,1-f.time*3.2) : 0
    this.second.visible=f.stage==='fight' && f.weight>=10
    const tremor=shake*f.impact*(Math.sin(t*31)*.015+Math.sin(t*47)*.006)
    const flex = (f.stage==='fight' ? f.tension*(f.heavy?1.21:.99) : f.stage==='bite' ? .6+.38*Math.exp(-4*f.time) : f.twitch?.19:0)+tremor*5
    this.grip.position.set((this.second.visible?.211:.288)+tremor,-.24+tremor-(f.stage==='bite'?.035:0)+Math.sin(t*1.8)*.004,-.54)
    this.grip.rotation.set(-1.11+tremor + charge*.85 + cast*.82 + flex*.22,0,.105+Math.sin(t*.69)*.008,'ZXY')
    if(this.second.visible){
      this.wrist.set(-.04,-.038,.016).add(this.second.position).applyQuaternion(this.grip.quaternion).add(this.grip.position)
      this.forearm.position.lerpVectors(this.elbow,this.wrist,.5)
      this.forearm.scale.y=this.wrist.distanceTo(this.elbow)
      this.forearm.quaternion.setFromUnitVectors(this.up,this.wrist.sub(this.elbow).normalize())
    }
    if(f.holding && f.stage==='fight') this.crank.rotation.x+=dt*11
    this.tip.set(0,.377,0)
    this.segments.forEach((mesh,i)=>{
      const a=flex*(i/17)**1.8
      this.bend.set(0,Math.cos(a),-Math.sin(a))
      mesh.position.copy(this.tip).addScaledVector(this.bend,.06)
      mesh.quaternion.setFromUnitVectors(this.up,this.bend)
      this.tip.addScaledVector(this.bend,.12)
    })
    this.glow.update(level(p),t,this.segments)
    if(!this.line.visible) return
    this.bobber.position.copy(f.float)
    this.bobber.rotation.z=Math.sin(t*3)*.1+(f.twitch ? Math.sin(t*26)*.26 : 0)
    this.bobber.scale.setScalar(1+Math.min(.48,f.distance/45))
    const tip=thirdTip??this.tipWorld()
    const coords=this.line.geometry.attributes.position
    for(let i=0;i<coords.count;i++){
      const ratio=i/(coords.count-1)
      this.end.lerpVectors(tip,f.float,ratio)
      this.end.y-=Math.sin(ratio*Math.PI)*(.22+f.distance*.019)*(1-flex)
      this.end.x+=Math.sin(ratio*Math.PI)*wind*.011*Math.cos(t*.93)*(1-flex)
      coords.setXYZ(i,this.end.x,this.end.y,this.end.z)
    }
    coords.needsUpdate=true
  }
}
