import * as T from 'three'
import { species } from './collection'
import { Model, disposeGroup } from './shapes'
import { clamp } from './data'
import type { Fishing } from './fishing'
import type { Atmosphere } from './atmosphere'

// In local space the head points along -X. Tail pivots at the narrow part of the body.
export function specimen(id:number) {
  const {shape,color:c}=species[id]
  const body=new Model(), tail=new Model()
  const dark=new T.Color(c).multiplyScalar(.44).getHex()
  const light=new T.Color(c).lerp(new T.Color(0xfff7d6),.49).getHex()
  const shark=shape==='shark'||shape==='hammer'
  const dragon=shape==='dragon', croc=shape==='croc', squid=shape==='squid'
  const h=shape==='carp'?.19:shape==='long'?.086:.127
  const accent=[7,15,28,29,41].includes(id)?0xf56733:dark
  const eye=(x:number,y:number,z:number,r:number,s:number)=>{
    body.oval(0xfcd378,x,y,s*z,r,r,r,0,0,1)
    body.oval(0x182324,x-.002,y,s*(z+r*.51),r*.8,r*.8,r*.64,0,0,1)
    body.oval(0xfffbda,x-.004,y+.004,s*(z+r*1.08),r*.21,r*.21,r*.21)
  }
  if(croc) {
    body.oval(c,-.03,0,0,.28,.082,.112,0,0,2)
    body.oval(c,-.29,.016,0,.134,.067,.092,0,0,1)
    body.oval(c,-.409,.012,0,.14,.034,.068,0,0,2)
    body.oval(0x242723,-.421,-.011,0,.126,.015,.065)
    body.oval(light,-.409,-.024,0,.138,.02,.069,0,0,1)
    for(const s of [-1,1]){
      body.oval(c,-.322,.068,.052*s,.045,.041,.035,0,0,1)
      eye(-.342,.079,.075,.015,s)
      body.oval(dark,-.508,.038,.021*s,.012,.007,.009)
      for(const x of [-.167,.124]){
        body.oval(c,x,-.03,.117*s,.074,.032,.04,.21,s*.63,1)
        body.oval(dark,x+.043,-.066,.156*s,.064,.018,.025)
      }
      for(let i=0;i<8;i++) body.rod(0xf9e6b8,-.517+i*.019,-.01,s*(.048+.013*Math.sin(i*.5)),.006,0,.025)
      for(let i=0;i<14;i++) body.rod(dark,-.236+i*.033,.075-.039*((i-7)/7)**2,s*.038,.006,.02,.042)
    }
    tail.oval(c,.12,.002,0,.24,.056,.054,0,0,1)
    for(let i=0;i<10;i++) tail.rod(dark,i*.031,.058-i*.003,0,.001,.021,.044)
  } else if(squid) {
    body.oval(c,-.2,0,0,.276,.114,.109,0,0,2)
    body.oval(light,.044,0,0,.105,.092,.084,0,0,1)
    for(const s of [-1,1]){
      eye(.043,.013,.08,.035,s)
      body.fin(c,[[-.51,0,0],[-.32,s*.17,0],[-.23,0,0]])
    }
    for(let i=0;i<9;i++){
      const a=Math.sin(i*3.8), b=Math.cos(i*3.8)
      tail.tube(i%2?c:dark,.011,[[0,0,0],[.14,a*.09,b*.079],[.28,a*.085+.044,b*.097],[.37+.12*b,a*.125-.035,b*.16]])
    }
  } else if(shape==='ray'){
    body.oval(c,-.16,0,0,.28,.069,.26,0,0,2)
    for(const s of [-1,1]){
      body.fin(c,[[-.42,0,0],[-.018,.099,s*.54],[.13,-.026,0]])
      eye(-.31,.05,.079,.02,s)
    }
    tail.tube(dark,.013,[[0,0,0],[.19,-.024,0],[.44,.017,.038]])
  } else if(dragon){
    body.tube(c,.072,[[-.42,.101,0],[-.23,.092,.012],[-.08,-.08,.01],[.09,-.066,0],[.22,.024,0]])
    body.oval(c,-.4,.131,0,.124,.078,.087,0,0,1)
    for(const s of [-1,1]){
      eye(-.433,.164,.078,.018,s)
      body.rod(0xf5ca64,-.32,.222,.06*s,0,.022,.19,-.68)
      body.tube(0xe8c278,.005,[[-.48,.126,.043*s],[-.54,.09,.13*s],[-.41,.023,.185*s]])
    }
    for(let i=0;i<12;i++) body.rod(0xeab45c,-.28+i*.047,.104-.102*Math.sin(i*.41-.26),0,0,.029,.08,-.36)
    tail.oval(c,.085,.024,0,.189,.059,.068,0,0,1)
    tail.fin(0xf1b358,[[.18,0,0],[.35,.169,0],[.315,-.083,0]])
  } else {
    body.oval(c,-.09,0,0,.392,h,.099,0,0,3)
    body.oval(light,-.101,-h*.36,0,.36,h*.75,.093,0,0,2)
    body.oval(c,.135,0,0,.208,h*.62,.061,0,0,2)
    body.fin(accent,[[-.134,h*.7,0],[shark?.069:.02,h*(shark?2.21:1.42),0],[.142,h*.5,0]])
    if(shape==='hammer') body.oval(c,-.397,.029,0,.068,.046,.258,0,0,2)
    if(shape==='bill') body.oval(dark,-.57,.006,0,.206,.011,.011)
    for(const s of [-1,1]){
      eye(-.366,h*.29,shape==='hammer'?.235:.067,shark?.015:.021,s)
      body.fin(accent,[[-.167,0,.068*s],[.041,-h*.92,(shark?.29:.158)*s],[.035,-.008,.072*s]])
      body.tube(0x342e25,.004,[[-.479,-.01,0],[-.445,-.032,s*.042],[-.364,-.045,s*.062]])
      if(shark){
        for(let i=0;i<5;i++) body.oval(dark,-.262+i*.018,.012,s*(.089+i*.002),.004,.039,.005,-.19)
        for(let i=0;i<7;i++) body.rod(0xfffce0,-.445+i*.012,-.036-i*.002,s*(.041+i*.0038),.006,0,.019)
      } else {
        body.tube(dark,.003,[[-.289,.051,.073*s],[-.26,0,.092*s],[-.299,-.066,.072*s]])
        for(let i=0;i<12;i++){
          const x=-.233+i*.038
          const z=.1*Math.sqrt(1-((x+.09)/.394)**2)
          const stripe=id===15||id===7||id===21||id===27
          if(stripe && i%4===0) body.oval(id===15||id===7?0xfff3de:dark,x,0,z*s,.026,h*.79,.015,.12)
          if(!stripe) body.oval(i%3===0?dark:light,x,.016+Math.sin(i*7+id)*.025,z*s,.008,.006,.006)
        }
      }
    }
    tail.oval(c,.034,0,0,.098,.045,.046,0,0,1)
    for(const s of [-1,1]) tail.fin(accent,[[.038,0,0],[.227,(shark && s>0?.224:.135)*s,0],[.14,0,0]])
  }
  const group=new T.Group(), flap=tail.mesh()
  flap.position.x=squid||shape==='ray'?.075:croc?.168:dragon?.209:.258
  group.add(body.mesh(),flap)
  return {group,flap}
}

export class WildCatch {
  private root=new T.Group()
  private animal?:ReturnType<typeof specimen>
  private id=-1
  private underwater=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthWrite:false, uniforms:{time:{value:0}},
    vertexShader:`
      varying vec2 coords;
      void main(){
        coords=uv;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      uniform float time;
      varying vec2 coords;
      void main(){
        float k=coords.x+.32*coords.y;
        float caustic=sin(23.*k+time*1.5)*.5+.5;
        float ray=pow(caustic,4.)*.28+pow(.5+.5*sin(73.*k+cos(k*21.+time)),9.)*.12;
        float a=pow(coords.y,1.6);
        vec3 col=mix(vec3(.002,.022,.043),vec3(.05,.38,.43),a);
        col+=vec3(.29,.68,.69)*ray*a;
        col*=1.-.81*dot(coords-.5,coords-.5);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  private bubbles=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp((12.+12.*sin(position.x*4.))/gl_Position.w,2.,24.);
      }`,
    fragmentShader:`
      void main(){
        float r=length(gl_PointCoord-.5);
        float edge=smoothstep(.31,.46,r)*(1.-smoothstep(.46,.5,r));
        float light=1.-smoothstep(.02,.14,length(gl_PointCoord-vec2(.29,.25)));
        gl_FragColor=vec4(.8,1.,1.,edge*.31+light*.84);
      }`
  }))
  constructor(scene:T.Scene) {
    const points=Array.from({length:390},(_,i)=>i%3===1?Math.random()*6-4:Math.random()*7-3.5)
    this.bubbles.geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
    this.bubbles.layers.set(2)
    this.underwater.layers.set(2)
    this.underwater.frustumCulled=false
    this.underwater.renderOrder=-10
    scene.add(this.root,this.bubbles,this.underwater)
  }
  update(f:Fishing,camera:T.Camera,sky:Atmosphere) {
    const dive=f.stage==='fall'
    const active=f.stage==='fight'||f.stage==='bite'||(f.stage==='wait' && f.twitch)
    this.root.visible=dive||active
    this.bubbles.visible=dive
    sky.shadow(0,0,1,0)
    if(!this.root.visible) return
    if(this.id!==f.fishId || !this.animal){
      disposeGroup(this.root)
      this.id=f.fishId
      this.animal=specimen(this.id)
      this.animal.group.traverse(obj=>obj.layers.enable(2))
      this.root.add(this.animal.group)
    }
    const t=f.time
    const {shape}=species[this.id]
    const size=clamp(f.length*.01,.35,6)
    const shark=shape==='shark'||shape==='hammer',croc=shape==='croc'
    this.animal.flap.rotation.y=Math.sin(t*10)*.47
    this.root.rotation.set(0,0,0)
    if(dive){
      this.underwater.material.uniforms.time.value=t
      this.bubbles.position.copy(camera.position)
      this.bubbles.position.y+=t-1
      const yaw=camera.rotation.y
      this.root.rotation.y=yaw+.28
      this.root.position.set((2.1-t)*3.1,.02+Math.sin(4*t)*.18,-3.5).applyAxisAngle(T.Object3D.DEFAULT_UP,yaw).add(camera.position)
      this.root.scale.setScalar(size)
      return
    }
    const fight=f.stage==='fight'
    const jump=fight && !croc ? Math.max(0,Math.sin(t*2.4-.53))**3 : 0
    const breach=jump*(this.id===29?1.25:shark?.23:.49)
    const visibleSize=Math.min(size,.65+camera.position.distanceTo(f.float)*.39)
    this.root.scale.setScalar(visibleSize)
    this.root.position.copy(f.float)
    this.root.position.y=visibleSize*(croc?-.045:shark?-.143:-.22)+breach
    this.root.rotation.y=camera.rotation.y+.5*Math.sin(t*2.1)
    this.root.rotation.z=-jump*.47
    if(croc && fight) this.root.rotation.x=Math.sin(t*6)*Math.PI
    sky.shadow(f.float.x,f.float.z,visibleSize*.68,1-jump*.6)
  }
}
