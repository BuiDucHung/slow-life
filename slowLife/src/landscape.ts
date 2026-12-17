import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, ground, radius, type Quality } from './data'

let seed = 1721
export function random() {
  seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const circle = Math.PI * 2
const loader = new T.TextureLoader()
export function texture(name:string,u=1,v=1) {
  const tex = loader.load('/textures/' + name + '.jpg')
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(u,v)
  tex.anisotropy = 4
  return tex
}
export function surface(color:T.ColorRepresentation,map?:T.Texture) {
  return new T.MeshStandardMaterial({color,map:map??null,roughness:0.88})
}
export const pathZ = (x:number) => 26.55 + 0.19*x + Math.sin(x*0.78)*0.38
export const nearPath = (x:number,z:number) => x>-1.4 && x<8.4 && Math.abs(z-pathZ(x))<1.05
type Placement = [number,number,number,number,number,number,number,number?]
export function batch(parent:T.Object3D,geo:T.BufferGeometry,mat:T.Material,items:Placement[],shadows=false) {
  const mesh = new T.InstancedMesh(geo,mat,items.length)
  const obj = new T.Object3D()
  items.forEach(([x,y,z,sx,sy,sz,angle,tint],i) => {
    obj.position.set(x,y,z)
    obj.rotation.set(0,angle,0)
    obj.scale.set(sx,sy,sz)
    obj.updateMatrix()
    mesh.setMatrixAt(i,obj.matrix)
    if (tint!==undefined) mesh.setColorAt(i,new T.Color(tint))
  })
  mesh.castShadow = shadows
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

export class Landscape {
  obstacles: {x:number;z:number;r:number}[] = []
  private terrainMesh!:T.Mesh
  private ridge=new T.Group()
  private woodland=new T.Group()
  private vegetation=new T.Group()
  private stones=new T.Group()
  private trunks: typeof this.obstacles=[]
  private rocks: typeof this.obstacles=[]
  private place=0
  private breeze = {value:0}
  private clock = {value:0}
  private density: T.InstancedMesh[] = []
  private trees: T.InstancedMesh[] = []
  private soil = surface(0xffffff,texture('grass',32,32))
  private rock = surface(0xb9c2be,texture('rock'))
  constructor(private scene:T.Scene) {
    scene.add(this.ridge,this.woodland,this.vegetation,this.stones)
    this.terrain()
    this.pines()
    this.trunks=this.obstacles
    this.obstacles=[]
    this.plants()
    this.shore()
    this.rocks=this.obstacles
    this.change(0)
  }
  change(place:number) {
    this.place=place
    const offshore=place===2 || place===9
    this.terrainMesh.visible=this.stones.visible=!offshore
    this.ridge.visible=![2,6,8,9].includes(place)
    this.woodland.visible=[0,3,5,7,13,16,18,21,26].includes(place)
    this.vegetation.visible=!offshore && place!==5
    this.obstacles=offshore?[]:this.woodland.visible?[...this.trunks,...this.rocks]:this.rocks
    this.terrainMesh.material=place===5||place===21?this.snow:this.soil
  }
  private snow=surface(0xe2f1ff)
  private sway(mat:T.Material, strength:number) {
    mat.onBeforeCompile = shader => {
      shader.uniforms.windTime = this.clock
      shader.uniforms.windForce = this.breeze
      shader.vertexShader = 'uniform float windTime, windForce;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',`
          #include <begin_vertex>
          float phase = instanceMatrix[3].x*1.2+instanceMatrix[3].z*.85;
          transformed.x += sin(windTime+phase+position.y*1.8)*windForce*pow(max(0.,position.y),2.)*${strength.toFixed(3)};
        `)
    }
    mat.customProgramCacheKey = () => String(strength)
  }
  private terrain() {
    const plane = new T.PlaneGeometry(168,168,235,235).rotateX(-Math.PI/2)
    const coords = plane.attributes.position
    const colors:number[] = []
    const dirt = texture('ground',38,38)
    for (let i=0;i<coords.count;i++) {
      const x=coords.getX(i),z=coords.getZ(i)
      const y=ground(x,z)
      coords.setY(i,y)
      const tint = 0.82 + 0.12*Math.sin(x*.68+Math.sin(z))*Math.cos(z*.46)+random()*.13
      colors.push(.74*tint,1.11*tint,.76*tint)
    }
    plane.computeVertexNormals()
    plane.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    this.soil.vertexColors = true
    this.soil.onBeforeCompile = shader => {
      shader.uniforms.dirt = {value:dirt}
      shader.vertexShader = 'varying vec3 localPos;\n' + shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPos=position;')
      shader.fragmentShader = 'varying vec3 localPos; uniform sampler2D dirt;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float sand = 1.-smoothstep(.05,.48,localPos.y);
        float mottling = smoothstep(.6,1.,sin(localPos.x*.49)*cos(localPos.z*.79));
        diffuseColor.rgb=mix(diffuseColor.rgb, texture2D(dirt,vMapUv*1.35).rgb, max(sand,mottling*.55));
      `)
    }
    const mesh = new T.Mesh(plane,this.soil)
    mesh.receiveShadow = true
    this.terrainMesh=mesh
    this.scene.add(mesh)
    for(let ring=0;ring<3;ring++){
      const points:number[]=[], indices:number[]=[]
      const steps=320
      for(let i=0;i<=steps;i++){
        const a=i/steps*circle
        const r=72+ring*40+Math.sin(7*a)*6
        const h=13+ring*12+Math.sin(5*a+2*ring)*6+Math.cos(8*a+ring)*4+Math.sin(18*a)*1.8+random()*1.1
        points.push(r*Math.cos(a),-7,r*Math.sin(a),r*Math.cos(a),h,r*Math.sin(a))
        if(i>0) indices.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
      geo.setIndex(indices)
      this.ridge.add(new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,color:[0x4e706a,0x648487,0x93a9a9][ring]})))
    }
  }
  private pines() {
    const atlas = loader.load('/pine.png')
    atlas.colorSpace = T.SRGBColorSpace
    const trunks:Placement[] = []
    const forest:Placement[][] = [[],[]]
    for(let i=0;i<1700;i++){
      const x=random()*136-68, z=random()*136-68
      const edge=radius(x,z)
      if(edge<1.04 || x>-17 && x<16 && z>21 && z<41 || nearPath(x,z)) continue
      const near = Math.abs(x)<47 && Math.abs(z)<47
      if(near && random()<0.45) continue
      const y=ground(x,z)-0.15
      const h=(6+random()*11)*clamp(.73+(edge-1)*.36,.7,1.25)
      const variant = random()>.47 ? 0 : 1
      const w = h*(.28 + random()*.18)
      const shade = [0x849d88,0x728e7d,0x799268,0x9aa67b,0x789485][i%5]
      forest[variant].push([x,y,z,w,h,w,random()*circle,shade])
      if(near){
        const r=h*.013
        trunks.push([x,y+h*.29,z,r,h*.58,r,random()*circle])
        this.obstacles.push({x,z,r:r+.22})
      }
    }
    batch(this.woodland,new T.CylinderGeometry(.63,1,1,8),surface(0xf6e8d5,texture('bark',1,3)),trunks,true)
    forest.forEach((items,index)=>{
      const trees = Array.from({length:3},(_,i)=>{
        const g = new T.PlaneGeometry(1,1,1,5).translate(0,.5,0).rotateY(i*Math.PI/3)
        const uv=g.attributes.uv
        for(let j=0;j<uv.count;j++) uv.setX(j,uv.getX(j)*.495+.0025+index*.5)
        return g
      })
      const mat=new T.MeshLambertMaterial({map:atlas,side:T.DoubleSide,alphaTest:.43})
      this.sway(mat,0.034)
      items.sort((a,b)=>Math.hypot(a[0],a[2])-Math.hypot(b[0],b[2]))
      this.trees.push(batch(this.woodland,mergeGeometries(trees),mat,items,true))
    })
  }
  private plants() {
    const blades:number[] = [],colors:number[]=[]
    for(let i=0;i<14;i++){
      const a=random()*circle
      const x=Math.sin(a)*random()*.44,z=Math.cos(a)*random()*.44
      const y=.35+random()*.58, d=.03+random()*.026
      blades.push(x-d,0,z-d*.5,x+d,0,z+d*.5,x+Math.sin(a)*.24,y,z+Math.cos(a)*.24)
      colors.push(.32,.37,.22,.32,.41,.25,1,1,.72)
    }
    const grassGeo=new T.BufferGeometry()
    grassGeo.setAttribute('position',new T.Float32BufferAttribute(blades,3))
    grassGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    const grassMat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
    this.sway(grassMat,.22)
    const grass:Placement[]=[], reeds:Placement[]=[],heads:Placement[]=[]
    for(let i=0;i<8200;i++){
      const x=random()*88-44,z=random()*84-42
      const y=ground(x,z)
      if(y<-.35 || nearPath(x,z) || (z>26.8 && z<38 && x>-16 && x<12.65) || Math.abs(x)<2 && z>12 && z<28) continue
      const waterside = y<.35
      const h=(.12+random()*.43)*(waterside ? 2.5 : 1)
      const size=.42+random()*.76
      grass.push([x,y-.035,z,size,h,size,random()*circle,[0x909c52,0x8f9b4a,0xb2ab5d,0x738648][i%4]])
      if(waterside && random()>.44) {
        reeds.push([x,y+h*.5,z,.016,h,.016,0])
        heads.push([x,y+h,z,.032,.16,.032,0])
      }
    }
    this.density.push(batch(this.vegetation,grassGeo,grassMat,grass))
    batch(this.vegetation,new T.CylinderGeometry(.5,1,1,5),surface(0x7a853e),reeds)
    batch(this.vegetation,new T.CylinderGeometry(.92,1,1,6),surface(0x76472f),heads)
    const leaves:Placement[]=[],flowers:Placement[]=[],petals:Placement[]=[]
    for(const [cx,cz] of [[3.1,28.9],[3.4,30.3],[10.8,26.7],[12.9,28.4],[-3.3,26],[2.6,25.5],[13.6,29.4],[-6,26.1],[5,26.1]]) {
      for(let i=0;i<95;i++){
        const a=random()*circle, r=random()*1.05
        const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r
        const y=ground(x,z)+.19+random()*.51*(1-r*.68)
        leaves.push([x,y,z,.22,.13,.15,a,[0x345b33,0x5c803b,0x52723c][i%3]])
        if(i%4) continue
        const color=[0x99b2e0,0xd6ccfe,0x8c9ed3,0xb1b6f2,0xe7d7ef][i%5]
        flowers.push([x,y+.24,z,.155,.13,.155,0,color])
        for(let j=0;j<19;j++){
          const b=random()*6.28, dy=random()*.16
          const dr=Math.sqrt(.16**2-dy**2)
          petals.push([x+Math.cos(b)*dr,y+.24+dy,z+Math.sin(b)*dr,.052,.043,.051,b,j%3 ? color : 0xd5d9fa])
        }
      }
    }
    batch(this.vegetation,new T.IcosahedronGeometry(1,0),surface(0xffffff),leaves)
    batch(this.vegetation,new T.IcosahedronGeometry(1,1),surface(0xffffff),flowers)
    this.density.push(batch(this.vegetation,new T.IcosahedronGeometry(1,0),surface(0xffffff),petals))
  }
  private shore() {
    const rocks:Placement[]=[], stones:Placement[]=[]
    for(let i=0;i<370;i++){
      const a=random()*circle, r=.96+random()*.13
      const x=32*Math.cos(a)*r,z=25*Math.sin(a)*r
      if (Math.abs(x)<2.5 && z>0 || nearPath(x,z) || radius(x,z) < .958) continue
      const s=(.1+random()**3*.91)
      rocks.push([x,ground(x,z)-s*.09,z,s*1.32,s*.73,s,random()*circle])
      if(s>.59) this.obstacles.push({x,z,r:s*.88})
    }
    for(let i=0;i<17;i++){
      const x=.1+i*.46,z=pathZ(x)
      stones.push([x,ground(x,z)+.015,z,.48,.08,.61,random()*.72])
    }
    const geo=new T.IcosahedronGeometry(1,1)
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      pos.setXYZ(i,x*(1+.17*Math.sin(y*4)),y*(1+.15*Math.cos(x*7)),z*(1+.19*Math.sin(x*5)))
    }
    geo.computeVertexNormals()
    batch(this.stones,geo,this.rock,rocks,true)
    batch(this.stones,geo,surface(0xdcdacc,texture('rock')),stones)
  }
  quality(q:Quality) {
    for(const mesh of this.density) mesh.count=Math.floor(mesh.instanceMatrix.count*({low:.34,medium:.68,high:1}[q]))
    for(const mesh of this.trees) mesh.count=Math.floor(mesh.instanceMatrix.count*({low:.65,medium:.86,high:1}[q]))
  }
  update(t:number,wind:number,wet:number,day:number) {
    this.breeze.value=.18+Math.min(1.2,wind/28)
    this.clock.value=t*(.72+wind*.018)
    this.rock.roughness=.92-.58*wet
    this.soil.color.set(this.place===7?0xffbb75:0xffffff).multiplyScalar(1-wet*.34)
    for (const mesh of this.density) {
      if (mesh.material instanceof T.MeshBasicMaterial) mesh.material.color.setScalar(.16+day*.79)
    }
  }
}
