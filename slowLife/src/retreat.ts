import * as T from 'three'
import { Model, disposeGroup } from './shapes'
import { specimen } from './creature'
import type { Progress, Settings } from './data'
import type { Fx, Fishing } from './fishing'

const smooth=(v:number)=>T.MathUtils.smoothstep(v,0,1)
const skin=0xd79b75
const wood=0x90552f
const pine=0x284f47
export class Retreat {
  private cup=new T.Group()
  private hand=new T.Group()
  private mug=new T.MeshStandardMaterial({color:0x2b6b67,roughness:.32})
  private drink=new T.MeshStandardMaterial()
  private wisps:T.Mesh<T.SphereGeometry,T.MeshBasicMaterial>[]=[]
  private steam=new T.Group()
  private spill=new T.Group()
  private saucer=new T.Vector3(-1.35,1.28,16.96)
  private cat=new T.Group()
  private tail=new T.Group()
  private aquarium=new T.Group()
  private collected=''
  private fire=new T.Group()
  private light=new T.PointLight(0xff923c,0,5)
  private roast=new T.Group()
  private grill=0
  private bugs=new T.Group()
  private reach=new T.Vector3()
  private rotation=new T.Quaternion()
  private idle=0
  private elapsed=-1
  private sipped=false
  private served=false
  private level=0
  private tilt=0
  lit=false
  constructor(scene:T.Scene) {
    const furniture=new Model()
    furniture.rod(wood,-1.35,1.245,16.96,.302,.29,.068)
    furniture.rod(0x523728,-1.35,.92,16.96,.06,.087,.61)
    furniture.rod(0x523728,-1.35,.65,16.96,.22,.24,.08)
    furniture.rod(0xe1c59b,-1.35,1.281,16.96,.112,.105,.008)
    for(const x of [-1.67,1.67]){
      furniture.rod(wood,x,2,19.38,.052,.06,2.83)
      furniture.rod(wood,x,2.43,16.79,.038,.041,2.22)
    }
    for(let i=0;i<12;i++) furniture.box(i%2?0xd2b579:0x4b7362,-1.65+i*.3,3.53,18,.307,.05,3.05,0,.065)
    scene.add(furniture.mesh())
    const cup=new T.Mesh(new T.CylinderGeometry(.085,.067,.159,40,1,true),this.mug)
    this.mug.side=T.DoubleSide
    cup.position.y=.085
    const handle=new T.Mesh(new T.TorusGeometry(.048,.012,9,24,Math.PI),this.mug)
    handle.rotation.z=Math.PI/2
    handle.position.set(-.086,.085,0)
    const coffee=new T.Mesh(new T.CylinderGeometry(.082,.066,.132,40),this.drink)
    coffee.position.y=.076
    const rim=new Model().rod(0xecc88c,0,.011,0,.07,.07,.012,0,0,0,40)
      .oval(0xf4d398,0,.083,.076,.026,.026,.006,0,0,1).mesh()
    // Hollow lip and foam on the liquid surface.
    const lip=new T.Mesh(new T.TorusGeometry(.084,.004,8,40),new T.MeshStandardMaterial({color:0xffebb6}))
    lip.rotation.x=Math.PI/2
    lip.position.y=.165
    this.cup.add(cup,coffee,lip,handle,rim,this.steam,this.hand)
    for(let i=0;i<10;i++){
      const vapor=new T.Mesh(new T.SphereGeometry(1,10,7),new T.MeshBasicMaterial({color:0xfff5db,transparent:true,depthWrite:false}))
      this.steam.add(vapor)
      this.wisps.push(vapor)
    }
    const fingers=new Model()
    fingers.oval(skin,-.147,.069,.048,.049,.064,.049,0,0,2)
    for(let i=0;i<4;i++) fingers.oval(skin,-.115,.115-i*.026,-.009,.039,.014,.03,.095,0,2)
    fingers.oval(skin,-.117,.117,.041,.047,.02,.025,.4,0,2)
    fingers.tube(pine,.064,[[-.151,.056,.077],[-.205,-.025,.134],[-.36,-.29,.39]])
    fingers.oval(0x547565,-.17,.028,.099,.068,.06,.066,0,0,1)
    this.hand.add(fingers.mesh())
    this.spill.add(new Model().oval(0x522d1c,0,0,0,.21,.008,.124,0,0,1).mesh())
    this.spill.position.set(-1.35,1.29,16.96)
    scene.add(this.cup,this.spill)
    this.companions(scene)
    this.camp(scene)
  }
  private companions(scene:T.Scene) {
    const c=new Model(),fur=0xd58a45
    c.oval(fur,0,.163,0,.133,.204,.15,0,0,2)
    c.oval(fur,0,.383,-.068,.141,.119,.129,0,0,2)
    for(const s of [-1,1]){
      c.rod(fur,s*.09,.481,-.063,.004,.074,.164,-s*.24,0,0,4)
      c.oval(0x28211d,s*.061,.388,-.18,.014,.02,.012)
      c.oval(0xffefd3,s*.054,.047,-.1,.048,.054,.085,0,0,1)
      c.oval(0xffefd3,s*.024,.349,-.185,.034,.03,.021,0,0,1)
    }
    c.oval(0x472c28,0,.363,-.206,.015,.01,.012)
    this.cat.position.set(.948,.614,15.78)
    this.cat.rotation.y=-.75
    this.tail.add(new Model().tube(fur,.034,[[0,.075,.056],[.24,.061,.14],[.36,.111,.21],[.43,.21,.17]]).mesh())
    this.cat.add(c.mesh(),this.tail)
    scene.add(this.cat)
    const tank=new T.Mesh(new T.BoxGeometry(1.77,.8,.59),new T.MeshStandardMaterial({
      color:0x72d3ce,transparent:true,opacity:.23,depthWrite:false}))
    tank.position.set(10.34,1.78,29.58)
    const stand=new Model().box(wood,10.34,1.03,29.58,1.85,.71,.68).box(pine,10.34,2.2,29.58,1.83,.074,.66)
    for(let i=0;i<14;i++) stand.oval(0x738466,9.55+i*.121,1.4,29.57,.15,.095,.22)
    scene.add(tank,stand.mesh(),this.aquarium)
    const bug=new Model()
    for(let i=0;i<10;i++){
      const x=Math.cos(i)*5,y=.32+i*.19,z=2+i*1.3
      bug.oval(0x39443f,x,y,z,.013,.013,.068)
      for(const side of [-1,1]) bug.oval(i%2?0xffab40:0x73d4cb,x+side*.042,y+.035,z,.058,.015,i%2?.052:.018,side*.74)
    }
    this.bugs.add(bug.mesh())
    scene.add(this.bugs)
  }
  private camp(scene:T.Scene) {
    const ring=new Model(), fire=new Model()
    for(let i=0;i<12;i++){
      const x=-2.7+Math.sin(i*.524)*.59,z=28+Math.cos(i*.524)*.59
      ring.oval(0x716358,x,.53,z,.235,.19,.228)
      fire.rod(i%2?0xff6731:0xffbd56,(x+2.7)*.47,.26,(z-28)*.47,0,.22,.54+.33*Math.sin(i*5),.17)
    }
    for(const sign of [-1,1]) ring.rod(wood,-2.7,.61,28,.098,.11,1.09,1.57,0,sign*.57)
    this.fire.position.set(-2.7,.61,28)
    this.fire.add(fire.mesh(true))
    this.light.position.set(-2.7,1.31,28)
    this.roast.add(new Model().rod(wood,0,0,0,.02,.02,1.66,1.57).oval(0xb46630,0,0,0,.32,.14,.087,0,0,2)
      .fin(0xd19352,[[.21,0,0],[.41,.145,0],[.41,-.145,0]]).mesh())
    this.roast.position.set(-2.7,1.29,28)
    scene.add(ring.mesh(),this.fire,this.light,this.roast)
  }
  cook(){this.lit=true;this.grill=6}
  reset(){
    this.level=this.idle=this.tilt=this.grill=0
    this.elapsed=-1
    this.served=this.lit=false
  }
  sip() {
    if(this.elapsed<0){ this.elapsed=0; this.sipped=false; this.served=true }
  }
  update(dt:number,t:number,p:Progress,s:Settings,f:Fishing,seat:boolean,cam:T.Camera,fx:(event:Fx)=>void,third=false) {
    this.cat.visible=s.pet
    this.cat.rotation.x=Math.sin(t*2)*.027
    this.tail.rotation.y=Math.cos(t*2)*.52
    this.bugs.position.set(Math.sin(t*.73)*1.7,.19*Math.cos(t*3.5),Math.sin(t)*.68)
    this.fire.visible=this.lit
    this.fire.scale.y=1+.21*Math.cos(t*11)
    this.light.intensity=this.lit?this.fire.scale.y*5:0
    this.grill=Math.max(0,this.grill-dt)
    this.roast.visible=this.grill>0
    this.roast.rotation.x=t*1.7
    const kept=p.journal.flatMap((r,i)=>r.kept?[i]:[]).sort((a,b)=>p.journal[b].weight-p.journal[a].weight).slice(0,3)
    if(kept.join()!==this.collected){
      this.collected=kept.join()
      disposeGroup(this.aquarium)
      for(const i of kept) this.aquarium.add(specimen(i).group)
    }
    this.aquarium.children.forEach((a,i)=>{
      const phase=t*.68+i*2
      a.position.set(10.34+.53*Math.sin(phase),1.67+i*.15+.044*Math.sin(t),29.58+.091*Math.cos(phase))
      a.rotation.y=Math.PI*(.5+Math.tanh(Math.cos(phase)*5)*.5)
      a.scale.setScalar(.45)
    })
    const waiting=f.stage==='wait'
    if(!waiting) this.served=false
    const able=seat && (waiting || f.stage==='ready')
    this.idle=able?this.idle+dt:0
    if(able && s.autoSip && (waiting?!this.served && f.time>1.05:this.idle>9)) this.sip()
    if(this.elapsed>=0) {
      this.elapsed+=dt
      if(!able || this.elapsed>2.91){
        this.elapsed=-1
        this.idle=0
      } else if(this.elapsed>1.27 && !this.sipped){
        fx('sip')
        this.sipped=true
      }
    }
    const old=this.level
    this.level=this.elapsed<0?Math.max(0,this.level-dt*5):smooth(this.elapsed/.99)*smooth((2.91-this.elapsed)/.91)
    this.tilt=this.elapsed<0?Math.max(0,this.tilt-dt*6):smooth((this.elapsed-.81)/.62)*smooth((2.13-this.elapsed)/.47)
    if(old>0 && this.level===0) fx('clink')
    const drop=p.boat<0 && f.stage==='fall' && f.wasSeated ? smooth(f.time*3)*smooth((5-f.time)*2):0
    this.hand.visible=this.level>.01 && !third
    this.spill.visible=drop>.7
    this.mug.color.set([0x22635a,0xede4c8,0x3f87af][s.drink])
    this.drink.color.set([0x472411,0x899538,0xea9543][s.drink])
    const k=third?0:this.level
    this.reach.set(-.161+.091*this.tilt,-.218+.012*this.tilt,-.395+.097*this.tilt)
      .applyQuaternion(cam.quaternion).add(cam.position)
    this.cup.visible=p.boat<0 || k>.01
    if(p.boat>=0) this.cup.position.set(-.31,-.64,-.37).applyQuaternion(cam.quaternion).add(cam.position)
    else this.cup.position.copy(this.saucer)
    this.cup.position.lerp(this.reach,k)
    this.cup.position.y+=.083*Math.sin(k*Math.PI)+drop*.083
    this.cup.position.x+=drop*.12
    this.cup.quaternion.identity().slerp(this.rotation.copy(cam.quaternion),k)
    this.cup.rotateX(.61*this.tilt)
    this.cup.rotateZ(-1.52*drop)
    this.wisps.forEach((m,i)=>{
      const u=(.57*t+i*.17)%1
      m.position.set(Math.sin(t*2+i+u*3)*.029,.16+u*.175,Math.sin(i*5+u*4)*.027)
      m.scale.setScalar(s.drink===2?.004:.011+u*.025)
      m.material.opacity=drop?0:(s.drink===2?.73:.16)*(1-u)
    })
  }
}
