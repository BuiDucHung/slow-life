import { approach, clamp, radius, type Progress } from './data'

export const boats=[
  {name:'Thúng tre',price:0,speed:2.8,turn:2.3,grip:5,size:1.15,color:0xb67a37,detail:'Gọn nhẹ, xoay tại chỗ để câu ven bờ.'},
  {name:'Xuồng ba lá',price:80,speed:4.2,turn:1.65,grip:15,size:1.96,color:0x87432d,detail:'Thân gỗ, dễ giữ thăng bằng trên mặt hồ.'},
  {name:'Kayak san hô',price:180,speed:6.4,turn:2.05,grip:10,size:1.83,color:0xe15c2a,detail:'Mũi thuôn, đổi hướng nhanh qua các ghềnh đá.'},
  {name:'Ca nô sóng xanh',price:480,speed:10.5,turn:1.38,grip:22,size:2.18,color:0x13608c,detail:'Động cơ đuôi, nhanh nhất để đi xa bến.'},
  {name:'Du thuyền hai phao',price:950,speed:7.2,turn:1.08,grip:40,size:2.46,color:0x176450,detail:'Sàn rộng, vững nhất khi giằng co với cá khổng lồ.'}
]
export const ownsBoat=(p:Progress,id:number)=>!!boats[id] && (!p.adventure || p.boats.includes(id))
export function buyBoat(p:Progress,id:number){
  if(!boats[id] || ownsBoat(p,id) || p.coins<boats[id].price) return false
  p.coins-=boats[id].price
  p.boats.push(id)
  return true
}

// Clearance around the pier, shore and the scenery protruding into the fishing area.
export function openWater(place:number,x:number,z:number,pad=0){
  if(radius(x,z)>.98-pad/23 || Math.abs(x)<1.92+pad && z>13.65-pad) return false
  const near=(cx:number,cz:number,r:number)=>Math.hypot(x-cx,z-cz)<r+pad
  if(place===1 && (near(-10,-15,.5)||near(-4,-15,.5))) return false

  if(place===1||place===7){
    const side=x>0?1:-1
    if(near(side*10,3,3.6)||near(side*6.5,13.2,2)) return false
  }
  if(place===2 && (near(-23,-16,12)||near(22,-27,11))) return false
  if((place===4||place===18) && Math.abs(x-7)<5.8+pad && z < -18+pad) return false
  if(place===6||place===8) for(let i=0;i<5;i++){
    if(Math.abs(x-(i%2?1:-1)*(8+i*3))<4.6+pad && Math.abs(z-(1-i*3))<1+pad) return false
  }
  if((place===12||place===17)&&near(0,-20,2.1)) return false
  if([14,25,27,30].includes(place) && [-17,0,17].some(u=>Math.abs(x-u)<4.8+pad && Math.abs(z+16+u*.22)<3.5+pad)) return false
  if(place>=10 && z < -19+pad && place!==21) return false
  return true
}

export function launchBoat(p:Progress,id:number,others:{x:number;z:number}[]){
  if(!ownsBoat(p,id)) return false
  for(const z of [10.6,5.2,-.2]) for(const x of [0,5.3,-5.3,10.6,-10.6]){
    if(openWater(p.place,x,z,boats[id].size) && others.every(a=>Math.hypot(a.x-x,a.z-z)>5)){
      Object.assign(p,{boat:id,x,z,heading:0,yaw:0,pitch:-.19})
      return true
    }
  }
  return false
}

export class Pilot {
  speed=0
  private helm=0
  private freeLook=0
  stop(){this.speed=this.helm=this.freeLook=0}
  steer(p:Progress,dt:number,throttle:number,right:number,look:number){
    const spec=boats[p.boat]
    this.helm=approach(this.helm,-clamp(right,-1,1)*spec.turn,8,dt)
    const target=spec.speed*clamp(throttle,-.45,1)
    this.speed=approach(this.speed,target,target?2.8:4.5,dt)
    if(!target && Math.abs(this.speed)<.03) this.speed=0
    p.heading+=this.helm*dt
    p.yaw+=this.helm*dt
    this.freeLook=look?1.2:Math.max(0,this.freeLook-dt)
    if(!this.freeLook && Math.abs(this.speed)>.1){
      const delta=p.heading-p.yaw
      p.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*4))
    }
    const x=p.x-Math.sin(p.heading)*this.speed*dt,z=p.z-Math.cos(p.heading)*this.speed*dt
    if(!openWater(p.place,x,z,spec.size)){
      this.speed=0
      return false
    }
    p.x=x
    p.z=z
    return true
  }
}
