import * as T from 'three'
import { places } from './collection'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { EnvironmentController } from './environment'
import { clamp, type Quality } from './data'

const skyVertex = `
varying vec3 vDirection;
void main() {
  vDirection = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  gl_Position.z = gl_Position.w;
}`
const skyFragment = `
varying vec3 vDirection;
uniform vec3 sun, horizon, zenith;
uniform float day, clouds, time, warm, polar;
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx)*0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
  vec3 d = normalize(vDirection);
  float h = max(0.,d.y);
  vec3 col = mix(horizon, zenith, smoothstep(0.,0.77,pow(h,0.68)));
  float a = max(0.,dot(d,sun));
  vec3 light = mix(vec3(1.,0.97,0.8),vec3(1.,0.56,0.24),warm);
  col += light*(pow(a,6.)*0.64 + pow(a,90.)*1.35 + smoothstep(.99945,.99975,a)*8.)*(1.-clouds*.81)*day;
  vec2 p = d.xz / (h+.095) * vec2(1.6,3.) + vec2(time*.009,0.);
  float n = noise(p)*.5+noise(p*2.1)*.26+noise(p*4.4)*.14+noise(p*9.2)*.065+noise(p*18.)*.035;
  float cloud = smoothstep(.58-clouds*.35,.8-clouds*.25,n)*smoothstep(.0,.22,h);
  col = mix(col, mix(horizon, vec3(1.25,1.17,1.06)*(.08+day),.42) * (.93+warm*.16),cloud*.87);
  vec2 star = vec2(atan(d.z,d.x),asin(d.y))*390.;
  col += (1.-day)*smoothstep(.999,1.,hash(floor(star)))*(1.-smoothstep(.06,.49,length(fract(star)-.5)))*1.8;
  if(polar>.5){
    float x=atan(d.x,-d.z);
    float ribbon=h-.32-.11*sin(x*4.+time*.22)-.045*cos(x*9.-time*.28);
    float beam=(.5+.5*noise(vec2(x*180.,time*.45)))*exp(-max(0.,ribbon)*6.);
    col+=mix(vec3(.025,.83,.55),vec3(.47,.19,.81),smoothstep(.0,.26,ribbon))*beam*smoothstep(-.045,.03,ribbon)*(1.-day);
  }
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const lakeVertex = `
uniform mat4 textureMatrix;
varying vec4 vMirror;
varying vec3 vWorld;
void main(){
  vMirror=textureMatrix*vec4(position,1.);
  vWorld=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`
const lakeFragment = `
uniform sampler2D tDiffuse, normals;
uniform float time, wind, rain, day, warm;
uniform vec3 sun, waterColor;
uniform vec4 shadowFish;
uniform vec2 drift;
uniform vec4 rings[5];
varying vec4 vMirror;
varying vec3 vWorld;
float hash(vec2 x){return fract(sin(dot(x,vec2(74.13,31.02)))*43758.5453);}
void main(){
  vec2 p=vWorld.xz;
  vec3 view=normalize(cameraPosition-vWorld);
  float distanceToEye=length(cameraPosition-vWorld);
  vec2 shift=drift*time*(.009+.013*wind);
  vec2 slopes=texture2D(normals,p*.062+shift).rg*2.-1.;
  slopes+=(texture2D(normals,p.yx*.137-shift*1.4).gr*2.-1.)*.54;
  slopes*=.078+.15*wind;
  float crest=0.;
  for (int i=0;i<5;i++){
    vec2 offset=p-rings[i].xy;
    float age=time-rings[i].z;
    float r=length(offset)-age*1.35;
    float pulse=exp(-abs(r)*5.)*max(0.,1.-age*.48)*rings[i].w;
    slopes+=offset/(length(offset)+.01)*cos(26.*r)*pulse*.24;
    crest+=max(0.,sin(r*26.))*pulse;
  }
  if(rain>.01 && distanceToEye<42.){
    vec2 cell=p*1.6;
    float age=fract(time*1.28+hash(floor(cell)));
    vec2 off=fract(cell)-.5;
    float ring=length(off)-age*.43;
    float strength=exp(-abs(ring)*68.)*(1.-age)*rain;
    slopes+=strength*off*.72;
    crest+=strength*.45;
  }
  vec3 normal=normalize(vec3(slopes.x,1.,slopes.y));
  float fresnel=.31+.66*pow(1.-max(0.,dot(normal,view)),3.5);
  vec2 uv=vMirror.xy/vMirror.w;
  uv+=slopes*vec2(.16,.29)*clamp(12./distanceToEye,.2,1.);
  vec3 refl=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
  float depth=1.-smoothstep(.54,1.,length(p/vec2(32.,25.)));
  vec3 water=mix(waterColor*1.45,waterColor*.64,depth)*(.16+day*.88);
  vec2 delta=(p-shadowFish.xy)/vec2(1.,.32);
  float shade=1.-smoothstep(.3,1.,length(delta)/max(.01,shadowFish.z));
  float shine=pow(max(0.,dot(reflect(-sun,normal),view)),420.);
  vec3 col=mix(water,refl*vec3(.85,.94,.96),fresnel);
  col*=1.-shade*shadowFish.w*.78;
  col+=vec3(1.,.89-warm*.26,.72-warm*.34)*shine*day*3.8+vec3(.51,.64,.59)*crest*(.24+day);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export class Atmosphere {
  sun = new T.DirectionalLight()
  ambient = new T.HemisphereLight(0xfff3e4,0x988169,1.4)
  fog = new T.FogExp2(0xd0d2bc,0.01)
  private direction = new T.Vector3()
  private rings = Array.from({length:5},()=> new T.Vector4(0,0,-100,0))
  private ringIndex = 0
  private skyUniforms = {
    polar:{value:0}, horizon: {value:new T.Color()}, zenith: {value:new T.Color()}, sun:{value:this.direction},
    day:{value:1}, clouds:{value:0}, time:{value:0}, warm:{value:0}
  }
  private sky = new T.Mesh(new T.SphereGeometry(320,48,28),
    new T.ShaderMaterial({ vertexShader:skyVertex, fragmentShader:skyFragment, side:T.BackSide,
      depthWrite:false, uniforms:this.skyUniforms }))
  private lake: Reflector
  private lakeUniforms: Record<string,T.IUniform>
  private lines = new Float32Array(6 * 950)
  private drops = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({
    transparent:true, color:0xd7edf5, opacity:0.26, depthWrite:false
  }))
  private splashPoints = new Float32Array(3 * 55)
  private spray = new T.Points(new T.BufferGeometry(),new T.PointsMaterial({size:0.04,color:0xc5ede3}))
  private splashTime = -10
  private motes = new T.Points(new T.BufferGeometry(),new T.PointsMaterial({
    size:0.026,color:0xffeab3, transparent:true, depthWrite:false, blending:T.AdditiveBlending
  }))
  private quality: Quality = 'high'
  private frame = 0
  private previousPlace=-1
  private previousDepth=false
  constructor(private scene:T.Scene) {
    this.sky.frustumCulled = false
    this.sky.renderOrder = -10
    const normals = new T.TextureLoader().load('/textures/water.jpg')
    normals.wrapS = normals.wrapT = T.RepeatWrapping
    this.lake = new Reflector(new T.PlaneGeometry(470,470),{
      textureWidth:768,textureHeight:512,multisample:0,clipBias:0.002,
      shader:{ name:'Pine Lake', vertexShader:lakeVertex,fragmentShader:lakeFragment,
        uniforms: {color:{value:null},textureMatrix:{value:null},tDiffuse:{value:null}, normals:{value:null},
          shadowFish:{value:new T.Vector4()}, waterColor:{value:new T.Color()}, rings:{value:null},time:{value:0}, wind:{value:0},rain:{value:0},day:{value:1},
          warm:{value:0},sun:{value:null},drift:{value:new T.Vector2()} } }
    })
    this.lake.rotation.x = -Math.PI / 2
    this.lakeUniforms = (this.lake.material as T.ShaderMaterial).uniforms
    this.lakeUniforms.normals.value = normals
    this.lakeUniforms.rings.value = this.rings
    this.lakeUniforms.sun.value = this.direction
    const reflect = this.lake.onBeforeRender
    this.lake.onBeforeRender = (...args) => {
      if (this.frame++ % (this.quality==='low' ? 3 : this.quality==='medium' ? 2 : 1) === 0)
        reflect.call(this.lake,...args)
    }
    this.sun.castShadow = true
    Object.assign(this.sun.shadow.camera, { left:-34,right:34,bottom:-34,top:34,near:1,far:155 })
    this.sun.shadow.camera.updateProjectionMatrix()
    this.sun.shadow.mapSize.setScalar(2048)
    this.sun.shadow.normalBias = 0.035
    this.sun.shadow.bias = -0.00015
    this.sun.shadow.radius = 3
    this.sun.target.position.set(0,0,16)
    this.drops.geometry.setAttribute('position',new T.BufferAttribute(this.lines,3))
    this.spray.geometry.setAttribute('position',new T.BufferAttribute(this.splashPoints,3))
    this.drops.frustumCulled = this.spray.frustumCulled = false
    const dust = new Float32Array(3*410)
    for (let i=0;i<dust.length;i+=3) {
      dust[i] = Math.random()*48-24
      dust[i+1] = Math.random()*5
      dust[i+2] = Math.random()*30+10
    }
    this.motes.geometry.setAttribute('position',new T.BufferAttribute(dust,3))
    this.sun.layers.enable(2)
    this.ambient.layers.enable(2)
    scene.fog = this.fog
    scene.add(this.sky,this.lake,this.sun,this.sun.target,this.ambient,this.drops,this.spray,this.motes)
  }
  shadow(x:number,z:number,size:number,strength:number) {
    this.lakeUniforms.shadowFish.value.set(x,z,size,strength)
  }
  private submerged=new T.Color(0x195268)
  setQuality(q:Quality) {
    this.quality = q
    const size = {low:320,medium:576,high:1024}[q]
    this.lake.getRenderTarget().setSize(size, Math.floor(size*0.66))
    this.sun.shadow.mapSize.setScalar(q==='high' ? 2048 : 1024)
    this.sun.shadow.map?.dispose()
    this.sun.shadow.map = null
    this.frame = 0
  }
  ripple(point:T.Vector3,t:number,scale:number) {
    this.rings[this.ringIndex++ % 5].set(point.x,point.z,t,scale)
    if (scale < 0.7) return
    this.splashTime = t
    this.spray.position.set(point.x,0,point.z)
  }
  update(env:EnvironmentController, camera:T.Camera,t:number, inside:boolean, place:number) {
    const {daylight:day,warmth:warm,cloud,mist,rain,wind,direction} = env
    const u = this.skyUniforms
    const below=camera.position.y<0
    if(this.previousPlace!==place || this.previousDepth!==below) this.frame=0
    this.previousPlace=place
    this.previousDepth=below
    this.scene.background=below?this.submerged:null
    camera.layers.mask=below?4:3
    u.polar.value=place===5?1:0
    this.lakeUniforms.waterColor.value.set(places[place].water)
    this.sky.position.copy(camera.position)
    this.direction.set(env.sunX,env.altitude,env.sunZ).normalize()
    u.day.value = day
    u.time.value = t
    u.clouds.value = cloud
    u.warm.value = warm
    const temp = new T.Color()
    u.zenith.value.set(0x579ace).lerp(temp.set(0x91a2af),cloud).lerp(temp.set(0xdbb5a1),warm*0.34)
      .lerp(temp.set(0x0c1b39),1-day)
    u.horizon.value.set(0xcde1e0).lerp(temp.set(0xffce92),warm).lerp(temp.set(0xa7b5b4),mist*0.85)
      .lerp(temp.set(0x314764),1-day)
    this.fog.color.copy(u.horizon.value)
    this.fog.density = (place===0?.009:.005) + mist*0.017 + rain*0.004
    if(below){
      this.fog.color.copy(this.submerged)
      this.fog.density=.125
    }
    this.sun.position.copy(this.direction)
    this.sun.position.y = Math.max(0.2,Math.abs(this.direction.y))
    this.sun.position.normalize().multiplyScalar(72).add(this.sun.target.position)
    this.sun.color.set(0xfff4d8).lerp(temp.set(0xffbd78),warm).lerp(temp.set(0x9bc9ff),1-day)
    this.sun.intensity = (0.44 + day * 2.8) * (1 - cloud * 0.68)
    this.ambient.color.set(0xc9e1ff).lerp(temp.set(0xffe5bf),warm).lerp(temp.set(0x8aaefa),1-day)
    this.ambient.intensity = 0.66 + day * 1.38
    const w = this.lakeUniforms
    w.time.value = t
    w.wind.value = clamp(wind/30)
    w.day.value = day
    w.rain.value = rain
    w.warm.value = warm
    w.drift.value.set(Math.sin(direction),Math.cos(direction))
    this.motes.position.set(Math.sin(t*.16)*1.8,Math.sin(t*.49)*.32,Math.cos(t*.3))
    this.motes.material.opacity = (1-rain)*(.54+warm*.34+.45*(1-day))
    this.motes.material.size=.026+.046*(1-day)
    const age = t-this.splashTime
    this.spray.visible = age < .65
    if (this.spray.visible) {
      for (let i=0;i<this.splashPoints.length;i+=3) {
        const r = age * (0.28 + (i % 11) * .21)
        this.splashPoints[i]=Math.sin(i*2.5)*r
        this.splashPoints[i+1]= age * (1.5 + i%7 * .26) - age*age*5.5
        this.splashPoints[i+2]=Math.cos(i*2.5)*r
      }
      this.spray.geometry.attributes.position.needsUpdate = true
    }
    this.drops.visible = rain>.01
    if (!this.drops.visible) return
    const count = Math.round(rain * (this.quality==='low' ? 380 : 950))
    this.drops.geometry.setDrawRange(0, count*2)
    for(let i=0;i<count*6;i+=6) {
      const x = camera.position.x + (i * 7.357 % 28) - 14
      const z = camera.position.z + (i * 5.531 % 28) - 14
      const y = 15 - (t*13+i*1.715)%15
      const covered = (Math.abs(x)<1.81 && z>16.4 && z<19.2 && y<3.35) || x>3.5 && x<12.5 && z>27 && z<36.5 && y<6
      this.lines[i] = x
      this.lines[i+1] = covered ? -3 : y
      this.lines[i+2] = z
      this.lines[i+3] = x + Math.sin(direction)*wind*.004
      this.lines[i+4] = covered ? -3 : y-.31
      this.lines[i+5] = z + Math.cos(direction)*wind*.004
    }
    this.drops.material.opacity = inside ? .2 : .33
    this.drops.geometry.attributes.position.needsUpdate = true
  }
}
