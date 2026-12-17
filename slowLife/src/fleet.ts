import * as T from 'three'
import { boats } from './boating'
import { Model, disposeGroup } from './shapes'
import type { Angler } from './online'

const teak=0x94532d, oak=0xd69a5b, rope=0xf3ce87, white=0xfff4d9, steel=0x8caaad, black=0x192f37, red=0xe34f26
const tau=Math.PI*2
export const boatHeight=(id:number,t:number)=> (id===4?.265:id===3?.175:.062)+Math.sin(t*1.72)*.031

function hull(id:number){
  const m=new Model(),light=new Model(),color=boats[id].color
  const deck=boatHeight(id,0)
  const edge=id===0?1.03:id===1?.66:id===2?.51:.88
  if(id===0){
    // Alternating strips of woven bamboo and a bound gunwale.
    const rim=(i:number,j:number)=>{
      const r=.64+.39*Math.sin(j*.115),a=i*tau/64
      return [Math.sin(a)*r,-.19+j*.05,Math.cos(a)*r]
    }
    for(let j=0;j<13;j++) for(let i=0;i<64;i++)
      m.quad(j===10?0x175348:(i+j)%2?color:0xd19a50,rim(i,j),rim(i+1,j),rim(i+1,j+1),rim(i,j+1))
    m.rod(teak,0,.037,0,.86,.84,.078,0,0,0,36)
    for(let k=0;k<3;k++) m.tube(k===1?rope:teak,.031,Array.from({length:25},(_,i)=>rim(i*64/24,12.6+k*.8)))
    for(let i=0;i<12;i++){
      const a=i*tau/12
      m.box(0x284f40,Math.sin(a)*1.03,.474,Math.cos(a)*1.03,.09,.143,.092,0,0,a)
    }
  }else if(id<4){
    const len=boats[id].size-.12
    const point=(i:number,side:number,row:number)=>{
      const u=i/20, bow=(1-u)**5
      const profile=id===3?Math.min(1,.046+u*4)*(1-.13*u):.045+.955*Math.sin(u*Math.PI)**.66
      const top=(id===3?.56:id===1?.38:.32)+bow*.24+(id===1?.21:.03)*u**6
      return [side*edge*profile*[.61,.86,.94,1][row],[-.2,.1,top-.09,top][row],len*(2*u-1)]
    }
    for(const s of [-1,1]){
      for(let i=0;i<20;i++){
        for(let j=0;j<3;j++) m.quad(j===2?white:j===0?black:color,point(i,s,j),point(i+1,s,j),point(i+1,s,j+1),point(i,s,j+1))
        if(s<0) continue
        m.quad(id===2?black:i%2?oak:0xb97745,point(i,-1,1),point(i+1,-1,1),point(i+1,1,1),point(i,1,1))
        if(id!==1 && (i<6||i>=14)) m.quad(id===3?white:color,point(i,-1,3),point(i,1,3),point(i+1,1,3),point(i+1,-1,3))
      }
      m.tube(id===1?teak:black,.037,Array.from({length:21},(_,i)=>point(i,s,3)))
    }
    for(const i of [0,20]) m.quad(color,point(i,-1,0),point(i,-1,3),point(i,1,3),point(i,1,0))
    if(id===1) for(const z of [-1,1]) m.box(oak,0,.338,z,1.02,.068,.25)
    if(id===2) for(const z of [-1.18,1.18]) for(const s of [-1,1]) m.tube(black,.017,[[s*.25,.36,z-.18],[-s*.25,.36,z+.18]])
    if(id===3){
      m.box(white,0,.52,-.81,1.5,.27,.39)
      m.box(0x438291,0,.78,-.81,1.46,.33,.045,0,.34)
      m.box(black,0,.946,-.752,1.54,.045,.048)
      m.box(white,0,.49,1.18,1.42,.18,.42)
      m.box(color,0,.52,1.41,1.47,.48,.14)
    }
  }else{
    for(const s of [-1,1]){
      m.rod(steel,s*.83,.02,0,.234,.247,4.1,0,Math.PI/2,0,20)
      m.oval(white,s*.83,.02,-2.04,.23,.235,.39,0,0,2)
      m.box(color,s*.99,.49,0,.08,.4,3.73)
      m.box(white,s*.99,.54,0,.1,.055,3.71)
      for(let i=0;i<6;i++) m.rod(steel,s*.99,.72,i*.72-1.8,.022,.022,.48)
      m.tube(white,.036,[[s*.99,.96,-1.8],[s*.99,.96,0],[s*.99,.96,1.8]])
    }
    for(let i=0;i<22;i++) m.box(i%2?oak:0xc08449,0,.254,(i-10.5)*.18,2.08,.099,.174)
    for(const z of [-1.61,1.5]){
      m.box(white,0,.47,z,1.8,.34,.47)
      m.box(color,0,.68,z,1.8,.096,.49)
    }
    for(let i=0;i<24;i++){
      const a=i*tau/24
      m.oval(i%6<2?white:red,1.075,.704+.264*Math.sin(a),.81+.264*Math.cos(a),.079,.09,.09,0,0,1)
    }
  }
  m.rod(black,0,deck+.23,0,.067,.091,.38)
  m.box(id<2?oak:black,0,deck+.396,0,id<2?edge*1.84:.55,.098,.408)
  if(id>=2) m.box(id===2?black:white,0,deck+.58,.237,.53,.4,.077)
  const group=new T.Group()
  const paddle=new T.Group()
  if(id<3){
    const oar=new Model().rod(teak,0,0,0,.03,.032,1.92,0,Math.PI/2)
    for(const z of id===2?[-1,1]:[-.9]) oar.oval(id===2?white:oak,0,0,z,.139,.037,.337,0,0,1)
    paddle.add(oar.mesh())
    paddle.position.set(edge*.83,.49,0)
    group.add(paddle)
  }else{
    const z=id===3?2.04:2.08
    m.box(black,0,.15,z,.3,.77,.2).box(black,0,.51,z,.49,.5,.48)
    m.box(red,0,.54,z,.505,.09,.49)
    m.box(white,0,.748,z,.456,.052,.464)
    for(const s of [-1,1]) light.oval(s===1?0x66ffba:0xff6a44,s*.71,.72,-1.36,.067,.039,.06)
  }
  const bagZ=id===0?.68:id===2?.95:.97
  m.box(0x276b65,0,.29+deck,bagZ,.46,.29,.283)
  m.box(white,0,.455+deck,bagZ,.5,.056,.31).box(black,0,.396+deck,bagZ+.164,.092,.088,.03)
  group.add(m.mesh())
  if(id>=3) group.add(light.mesh(true))
  const foam=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({
    color:0xe1f4ef,transparent:true,depthWrite:false,size:.052
  }))
  foam.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(144*3),3))
  foam.frustumCulled=false
  group.add(foam)
  return {group,paddle,foam,edge,id}
}

type Vessel=Pick<Angler,'id'|'x'|'z'|'boat'|'heading'|'speed'>
export class Fleet {
  private models=new Map<string,ReturnType<typeof hull>>()
  private lamp=new T.PointLight(0xffe7be,0,10)
  constructor(private scene:T.Scene){scene.add(this.lamp)}
  update(crew:Vessel[],t:number,dt:number,own:string,preview=false){
    this.lamp.intensity=preview?27:0
    for(const [key,v] of this.models){
      if(!crew.some(a=>key===a.id && v.id===a.boat)){
        v.group.removeFromParent()
        disposeGroup(v.group)
        this.models.delete(key)
      }
    }
    for(const a of crew){
      if(!boats[a.boat]) continue
      let vessel=this.models.get(a.id)
      if(!vessel){
        vessel=hull(a.boat)
        this.models.set(a.id,vessel)
        this.scene.add(vessel.group)
        vessel.group.position.set(a.x,0,a.z)
      }
      const {group:b,paddle,foam,edge}=vessel,pos=b.position
      const k=a.id===own||Math.hypot(pos.x-a.x,pos.z-a.z)>3?1:1-Math.exp(-dt*15)
      pos.x+=(a.x-pos.x)*k
      pos.z+=(a.z-pos.z)*k
      pos.y=boatHeight(a.boat,t)-boatHeight(a.boat,0)
      b.rotation.set(.013*Math.sin(t*2.3)+a.speed*.004,a.heading,.022*Math.sin(t*1.51),'YXZ')
      const motion=Math.min(1,Math.abs(a.speed)*.55)
      if(a.boat<3){
        paddle.rotation.x=-motion*(.52+.58*Math.sin(t*4.9))
        paddle.position.x=edge*(.83+.32*motion)
        paddle.position.z=-motion*.41*Math.cos(t*4.9)*Math.sign(a.speed)
      }
      foam.visible=motion>.08
      if(foam.visible){
        const dots=foam.geometry.attributes.position
        foam.material.opacity=.62*motion
        for(let i=0;i<dots.count;i++){
          const u=(t*1.6+i*.381)%1,h=(i*.723)%1
          const x=(i%2?1:-1)*(edge*.8+u*.85+h*.31)
          const z=Math.sign(a.speed)*(u*(1.25+Math.abs(a.speed)*.24)+.26+h*.35)
          dots.setXYZ(i,x,.039-pos.y+z*b.rotation.x+Math.sin(u*3.14)*.16*h,z)
        }
        dots.needsUpdate=true
      }
      if(preview) this.lamp.position.set(a.x+1,3.4,a.z+1.3)
    }
  }
}
