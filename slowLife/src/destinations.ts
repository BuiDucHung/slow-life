import * as T from 'three'
import { batch, random } from './landscape'
import { Model, disposeGroup } from './shapes'
import { ground } from './data'

const tau=2*Math.PI
const brown=0x6e4634, straw=0xd9aa65, roof=0x463e42
type Items=Parameters<typeof batch>[3]
export class Destinations {
  private root=new T.Group()
  private boats=new T.Group()
  private glow=new T.Group()
  private leaves=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshStandardMaterial(),180)
  private dummy=new T.Object3D()
  private wing=new T.Group()
  private wingL=new T.Group()
  private wingR=new T.Group()
  private place=-1
  private falls?:T.InstancedMesh
  constructor(scene:T.Scene) {
    scene.add(this.root,this.boats,this.glow,this.leaves,this.wing)
    this.leaves.frustumCulled=false
    this.wing.add(this.wingL,this.wingR)
    const body=new Model(), left=new Model(), right=new Model()
    for(let i=0;i<6;i++){
      const x=i*1.2,y=Math.sin(i)*.52,z=Math.cos(i)*2
      body.oval(0x363734,x,y,z,.086,.063,.26)
      left.fin(0x434541,[[x,y,z-.16],[x-.72,y+.14,z+.18],[x,y,z+.15]])
      right.fin(0x434541,[[x,y,z-.16],[x+.72,y+.14,z+.18],[x,y,z+.15]])
    }
    this.wing.add(body.mesh())
    this.wingL.add(left.mesh())
    this.wingR.add(right.mesh())
  }
  change(place:number) {
    if(this.place===place) return
    this.place=place
    disposeGroup(this.root)
    disposeGroup(this.glow)
    disposeGroup(this.boats)
    this.falls=undefined
    const model=new Model(), boats=new Model(), lights=new Model()
    const trunks:Items=[], foliage:Items=[], mountains:Items=[], caps:Items=[]
    const tree=(x:number,y:number,z:number,h:number,palette:number[])=>{
      trunks.push([x,y+h*.31,z,h*.033,h*.66,h*.033,0])
      for(let i=0;i<10;i++){
        const a=i*2.4,rad=h*(.05+random()*.24),s=h*(.16+random()*.109)
        foliage.push([x+Math.cos(a)*rad,y+h*(.62+random()*.22),z+Math.sin(a)*rad,s,s*.78,s,a,palette[Math.floor(random()*palette.length)]])
      }
    }
    const palm=(x:number,y:number,z:number,h:number)=>{
      const lean=Math.sin(x+z)*.24
      model.rod(0x9d7243,x,y+h*.45,z,.086,.23,h*.98,lean)
      const cx=x-h*.93*Math.sin(lean),cy=y+h*.9
      for(let k=0;k<10;k++){
        const a=k*tau/10,dx=Math.sin(a),dz=Math.cos(a),l=h*(.33+random()*.28)
        const point=(u:number,v:number)=>[cx+dx*l*u+dz*v,cy+l*(.93*u-1.06*u*u)+v*.3,z+dz*l*u-dx*v]
        const colour=[0x42732f,0x86a338,0x5c962f][k%3]
        for(const s of [-1,1]){
          model.fin(colour,[point(0,0),point(.52,s*l*.135),point(.52,0)])
          model.fin(colour,[point(.52,0),point(.52,s*l*.135),point(1,0)])
        }
      }
    }
    const peak=(x:number,z:number,w:number,h:number)=>{
      const top=place===1?.13:0
      mountains.push([x,h*.45,z,w,h*1.1,w*.66,0,place===1?0x66779d:0x71828b])
      const v=place===1?.29:.36
      caps.push([x,h*(1-.55*v)+.08,z,w*(top+(1-top)*v)*1.035,h*1.1*v,w*.69*(top+(1-top)*v),0,0xebf5ff])
    }
    const boathouse=(x:number,y:number,z:number,w:number,colour:number)=>{
      model.box(colour,x,y+1.48,z,w,3,4)
      for(const side of [-1,1]){
        model.box(place===2?straw:roof,x+w*.26*side,y+3.46,z,w*.65,.32,5.3,-side*.38)
        model.box(brown,x+w*.46*side,y+1,z+2.09,.17,4.2,.19)
        model.box(brown,x+w*.21*side,y+1.51,z+2.01,w*.23,1.52,.12)
        lights.box(0xffb657,x+w*.21*side,y+1.51,z+2.09,w*.185,1.24,.08)
      }
      model.box(brown,x,y+.09,z+.38,w+.58,.25,5.4)
    }
    if(place>=10){
      const at=(...ids:number[])=>ids.includes(place)
      const glow=[0x86ffc5,0xffbf59,0x58dcff,0xff5416,0x9767fe,0x49fdec,0xffdf84,0x7f87ff][place-26]
      for(let i=-9;i<=9;i++){
        const x=i*4.5,z=-27+Math.abs(i)*.82+random()*4,h=5+random()*13
        if(at(10,13,16,18,23,28)){
          const ice=place===28
          const height=h*(place===10?1.25:place===23?.5:.88)
          const rock=ice?0x46348c:place===23?0x3e4553:0x5b7671
          const depth=z-(i%3)*2-4
          model.rod(rock,x,height*.36,depth,1.3+random(),3.8,height,Math.sin(i)*.14,0,i,7)
          if(ice){
            for(let j=-1;j<=1;j++) lights.rod(j?0x607ade:glow,x+j,height*.34,z,.06,.63,height*(j?.54:.89),j*.26)
          }else if(place!==23){
            for(let j=0;j<6;j++){
              const u=x+2.4*Math.sin(i+j),y=height*(.24+j*.112)
              model.oval(rock,u,y,depth+1,1.64,2.1,1.6,i+j,0,1)
              model.oval(j%2?0x355e38:0x5e813c,u,y+1.5,depth+1.4,1.36,.89,1.2)
            }
            tree(x,height*.84,depth,3,[0x2a583e,0x568c37])
          }
        }
        if(at(11,14,17,19,20,25,27)){
          model.oval(place===20?0xd9af72:0xf2d49e,x,-.5,z,6,1.6,4,0,0,1)
          if(i%3) palm(x,.64,z,h*.45)
        }
        if(at(15,24,26)){
          tree(x,-.5,z,place===24?h*.7:7,[0x244c34,0x4b763b])
          for(let j=-2;j<=2;j++) model.rod(brown,x+j*.4,1,z+1,.055,.12,3,j*.43)
          if(glow) lights.oval(glow,x,1+random()*2,z+6,.09,.13,.09)
        }
        if(place===22) for(let j=0;j<6;j++){
          const u=x+j*.76
          model.rod(0x61713d,u,h*.4,z,.08,.12,h,j*.018)
          for(let k=0;k<6;k++) model.oval(0x729942,u,h*(.45+k*.07),z,1.2,.14,.46,k%2?.5:-.5)
        }
        if(at(31,32,33) && i%2===0){
          const y=place===32?11:place===33?h:7, c=place===33?0x302653:0xc4c3aa
          model.rod(c,x,y*.5,z,.83,1.03,y)
          model.box(c,x,y,z,2.7,.9,2.7)
          lights.rod(glow,x,y-.8,z,1.03,1.03,.28)
          lights.oval(glow,x,y+1.4,z,.51,.88,.51)
          if(place!==33 && i<8) model.box(c,x+4.5,y+.8,z-1,9.6,.83,5.2)
        }
        if(at(14,25,27,30) && i%5===0){
          const a=x*.76,b=z+9-i*.75,m=place===30?2.2:0
          boats.oval(place===14?0xf8eece:0x713d25,a,.11,b,3.7,.77,1.2,0,0,1)
          boats.rod(brown,a,4,b,.062,.12,8,m)
          if(place!==30){
            boats.fin(place===27?0x292138:0xfff4d4,[[a,7.66,b],[a,1,b],[a-3,1,b]])
            boats.fin(place===14?0xfff5ed:0xb54535,[[a+.23,6,b],[a+.23,1,b],[a+2.7,1,b]])
            boats.fin(place===25?0x1caeaa:0xd3a336,[[a,8,b],[a,7.4,b],[a-1.19,7.72,b]])
          }else{
            boats.box(brown,a,1,b,4.8,2.4,1.1,-.27)
            lights.oval(glow,a+1,2.1,b+.8,.22,.17,.17)
          }
        }
      }
      if(at(19,29)){
        model.rod(0x4a3840,0,9,-35,5,29,22)
        lights.rod(0xff5919,0,20,-35,5.2,5.9,1)
        for(let i=0;i<12;i++) lights.tube(0xff5426,.19,[[i-6,20,-30],[i*2-13,13,-23],[i*3-15,0,-13]])
      }
      if(place===20) for(let i=-1;i<=1;i++) model.rod(0xdba557,i*19,8,-32,.1,20,24,0,0,.45,4)
      if(at(12,17)){
        model.rod(0xd7c4ab,0,4,-20,1.4,2.2,10)
        lights.rod(0xffc05e,0,9,-20,1.62,1.62,1.33)
        if(place===12) for(let i=1;i<=6;i++) model.rod(0x984132,0,1.7*i,-20,.5,3.6-.15*i,1.6)
        else model.rod(0xba4535,0,10,-20,.1,2,1.4)
      }
    }
    if(place===3 || place===5 || place===21){
      for(let i=-6;i<=6;i++) peak(i*18,-64-random()*23,24+random()*18,22+random()*32)
      if(place===3) for(let i=0;i<4;i++) boathouse(-17+i*6,1.15,-31,5,0xb97040)
    }
    if(place===1){
      peak(14,-88,54,34)
      for(const x of [-10,-4]){
        model.rod(0xb53320,x,3,-15,.24,.39,6.55)
        model.rod(roof,x,.5,-15,.43,.44,1)
      }
      model.box(0xc8391c,-7,4.84,-15,8.6,.36,.34).box(0xb73320,-7,5.93,-15,9.9,.49,.86)
      model.box(0x38303a,-7,6.3,-15,10.5,.35,1.17).box(0xe5a542,-7,5.37,-14.8,.75,1.14,.17)
      for(const s of [-1,1]) model.box(roof,-7+5.5*s,6.45,-15,1.2,.34,1.17,.24*s)
    }
    if([1,4,7,6,8].includes(place)){
      const palette=place===1?[0xffb2c5,0xf7cad7,0xf5a9b5,0xe68aa8]:
        place===7?[0xca4521,0xd97924,0xf9b532,0xcb321d]:[0x246036,0x386d32,0x699e3f,0x43783e]
      for(let i=0;i<155;i++){
        const a=i*2.4,r=1.06+random()*.71,x=Math.cos(a)*32*r,z=Math.sin(a)*25*r
        if(z>20 && x>-8 && x<19 || place===8 && z<0) continue
        tree(x,ground(x,z)-.31,z,(place===4?9:4)+random()*(place===4?16:7),palette)
      }
      if(place===1||place===7) for(const s of [-1,1]) {
        tree(s*10,0,3,8,palette)
        tree(s*6.5,-.23,13.2,6.3,palette)
        model.oval(0x514e39,s*10,-.46,3,4,.93,3,0,0,1)
        model.oval(0x514e39,s*6.5,-.36,13.2,2.42,.67,2.1,0,0,1)
      }
    }
    if(place===4 || place===18){
      for(let i=0;i<21;i++) model.oval(0x445640,7+Math.sin(i*5)*9,1.1,-24.8+Math.cos(i)*1.1,4,6+random()*5,3,0,0,1)
      for(let i=0;i<14;i++) model.rod(0xc1e6db,3+i*.47,4.24,-19,.31,.42,8.5,0,-.13)
      const foam:Items=Array.from({length:130},()=>[0,0,0,1,1,1,0])
      this.falls=batch(this.root,new T.IcosahedronGeometry(.14),new T.MeshBasicMaterial({color:0xdeffff}),foam)
      this.falls.frustumCulled=false
    }
    if(place===2 || place===9) {
      model.box(place===2?0xbb8251:0xecebe4,4.8,.27,32,19,.5,12)
      for(let i=0;i<9;i++) model.rod(brown,-4+i*2.25,-.38,26.4,.19,.23,1.64)
      if(place===2){
        for(const x of [-23,22,62]){
          const z=x<0?-16:-27
          model.oval(0xffe1a1,x,-.53,z,13,1.64,7.9,0,0,2)
          for(let i=0;i<8;i++) palm(x+random()*16-8,.64,z+random()*4,4+random()*5)
        }
        for(let i=0;i<4;i++) boathouse(-28+i*6,.35,-12-i*1.65,4.6,0xac6634)
      } else {
        for(const side of [-1,1]){
          model.box(0xe0eaf1,side*1.72,.13,20.44,.34,.89,13.6)
          model.box(0x1c4168,side*1.72,.18,20.44,.39,.19,13.66)
        }
        for(const x of [-26,31,-9]){
          const z=x===-9?-55:-29
          boats.oval(0xf2efda,x,.22,z,4.18,.69,1.04)
          boats.rod(brown,x,4.8,z,.053,.071,9.6)
          boats.fin(x===31?0xd26c3c:0xffefd7,[[x,9.35,z],[x,1,z],[x-3.72,1,z]])
          boats.fin(0xfaf3d5,[[x+.23,8,z],[x+.23,1.42,z],[x+3.37,1.42,z]])
        }
      }
    }
    if(place===6 || place===8){
      for(let i=0;i<10;i++){
        const x=i*6.4-29,z=-25+Math.abs(x)*.24
        boathouse(x,.5,z,place===8?6.25:5,[0xefbb4f,0xe19b44,0xaa6146,0xd8bc74][i%4])
        if(place===6) palm(x+2,.26,z+2,7+random()*4)
      }
      if(place===8){
        for(let row=0;row<3;row++) {
          const z=9-row*11,h=6.4+row*.4
          model.tube(brown,.03,[[-20,h+2,z],[0,h-1,z],[20,h+2,z]])
          for(let i=-12;i<=12;i++){
            const x=i*1.64,y=h-1.46+3*(x/20)**2
            lights.oval([0xff4e25,0xff9933,0xffcd51,0xff5041][(i+12+row)%4],x,y,z,.3,.4,.3,0,0,1)
            model.rod(brown,x,y-.38,z,.17,.15,.083)
            lights.rod(0xffab3b,x,y-.56,z,.045,.041,.32)
          }
        }
      }
      for(let i=0;i<5;i++){
        const x=(i%2?1:-1)*(8+i*3),z=1-i*3
        boats.oval(0x733f23,x,.09,z,3.48,.48,.9,0,0,1)
        boats.box(0xbb763d,x,.32,z,5.3,.21,1.45)
        boats.rod(brown,x,1.21,z,.047,.06,2.52)
        if(place===6) for(let k=0;k<16;k++) boats.oval(k%2?0xed9823:0x8caa3c,x+Math.sin(k*5)*2,.6+random()*.25,z+Math.cos(k)*.49,.25,.24,.23)
        else boats.oval(0xff992e,x,2.22,z,.34,.49,.34,0,0,1)
      }
    }
    if(trunks.length) {
      batch(this.root,new T.CylinderGeometry(.63,1,1,7),new T.MeshLambertMaterial({color:brown}),trunks,true)
      batch(this.root,new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({flatShading:true}),foliage,true)
    }
    if(mountains.length){
      const geometry=new T.CylinderGeometry(place===1?.13:0,1,1,22)
      const mat=new T.MeshLambertMaterial({flatShading:true})
      batch(this.root,geometry,mat,mountains)
      batch(this.root,new T.CylinderGeometry(place===1?.335:0,1,1,22),mat,caps)
    }
    this.root.add(model.mesh())
    this.boats.add(boats.mesh())
    this.glow.add(lights.mesh(true))
    this.leaves.visible=![2,6,8,9].includes(place)
    const snow=place===5 || place===21
    this.leaves.count=snow?180:[1,7].includes(place)||place>=26?85:20
    this.leaves.material.color.set(snow?0xffffff:place===1?0xffa5cd:place===7?0xe47e22:place>=26?0xffcd88:0xb4c45c)
  }
  update(t:number,day:number,ripple:(p:T.Vector3)=>void) {
    this.wing.visible=day>.3
    this.wing.position.set(Math.sin(t*.13)*36,9+Math.sin(t*.5),-17+Math.cos(t*.13)*14)
    this.wing.rotation.y=-Math.PI/2+t*.13
    this.wingL.position.y=Math.sin(t*5)*.086
    this.wingR.position.y=this.wingL.position.y
    this.boats.position.y=.075*Math.sin(t*1.46)
    this.boats.position.x=Math.sin(t*.24)*1.4
    const obj=this.dummy
    if(this.leaves.visible){
      for(let i=0;i<this.leaves.count;i++){
        const y=9-(t*.72+i*1.51)%9
        obj.position.set(i*7.71%32-16+Math.sin(t+i),y,i*13.11%34-15)
        obj.rotation.set(t+i,i+t*.5,i)
        obj.scale.set(.031,.013,this.place===5?.026:.066)
        if(i%13===0 && y<.019) ripple(obj.position)
        obj.updateMatrix()
        this.leaves.setMatrixAt(i,obj.matrix)
      }
      this.leaves.instanceMatrix.needsUpdate=true
    }
    if(this.falls){
      for(let i=0;i<this.falls.count;i++){
        const y=(t*1.05+i*.397)%1
        obj.position.set(2.8+i*1.368%6.7,8.5*(1-y*y),-19.48+y*1.38+Math.sin(i)*.32)
        obj.scale.set(1,2.8,1)
        obj.updateMatrix()
        this.falls.setMatrixAt(i,obj.matrix)
      }
      this.falls.instanceMatrix.needsUpdate=true
    }
  }
}
