import { reward, species } from './collection'
import type { Progress } from './data'

export const rods=[
  {name:'Cần tre',price:0,color:0xb88142},
  {name:'Cần carbon',price:110,color:0x345666},
  {name:'Cần đại dương',price:520,color:0x268f9e},
  {name:'Cần Long Vương',price:1800,color:0xca7027}
]
export const outfits=['Áo rừng thông','Áo biển xanh','Áo hoàng hôn','Áo mận chín']
export const colors=[0x386453,0x397baa,0xc96036,0x8b4772]
export const gems=['Kim cương xanh','Kim cương tím','Ngọc huyền bí','Đá ngũ sắc','Bùa may mắn']
export const level=(p:Progress)=>p.levels[p.rod]
export const strength=(p:Progress)=>p.adventure ? p.rod*.1+level(p)*.045 : 0
export const aura=(n:number)=> n>=10?0xff77bc:n>=9?0xffb536:n>=7?0xb084ff:n>=5?0x34afff:n>=3?0x70efaa:0
export function equip(p:Progress,i:number,clothes=false){
  if(!p.adventure || !rods[i]) return
  const owned=clothes?p.outfits.includes(i):p.levels[i]>=0
  const cost=owned?0:clothes?80*i:rods[i].price
  if(p.coins<cost) return
  p.coins-=cost
  if(clothes){
    if(!owned) p.outfits.push(i)
    p.outfit=i
  }else{
    if(!owned) p.levels[i]=0
    p.rod=i
  }
}
export function recipe(p:Progress,charm:boolean){
  const n=level(p)
  const price=[20,35,60,90,140,240,360,550,830,1200][n]??0
  const chance=Math.min(100,([100,90,80,65,50,35,25,15,8,3][n]??0)+(charm?15:0))
  const needs=[1+Math.floor(n/3),Number(n>=3),Number(n>=5),Number(n>=7),Number(charm)]
  return {price,chance,needs,can:p.adventure && price>0 && p.coins>=price && needs.every((v,i)=>p.gems[i]>=v)}
}
export function forge(p:Progress,charm:boolean,roll=Math.random()){
  const r=recipe(p,charm)
  if(!r.can) return
  p.coins-=r.price
  r.needs.forEach((v,i)=>p.gems[i]-=v)
  if(roll*100>=r.chance) return false
  p.levels[p.rod]++
  return true
}
export function loot(p:Progress,id:number){
  if(!p.adventure) return []
  const rank=species[id].rank
  const drops=[0]
  if(rank>=3 || Math.random()<.12) drops.push(1)
  if(++p.quest%4===0) drops.push(2)
  if(rank>=5 || p.quest%7===0) drops.push(3)
  if(Math.random()<.09) drops.push(4)
  drops.forEach(i=>p.gems[i]++)
  return drops.map(i=>gems[i])
}
// A zero marks a relaxed catch. Older saves only have a count, so use a fixed legacy price.
export function keep(p:Progress,id:number,weight:number){
  p.journal[id].kept++
  const stock=p.basket[id] ??= []
  stock.push(weight)
}
export function stockOf(p:Progress,id:number){
  const stock=p.basket[id]??[]
  const index=stock.findIndex(w=>w>0)
  const weight=stock[index]
  const legacy=p.journal[id].kept-stock.length
  const price=weight?Math.round(reward(id)*(1+Math.sqrt(weight))):legacy>0?reward(id):0
  return {price,index,weight}
}
export function take(p:Progress,id:number,sell=false){
  if(!p.journal[id]?.kept) return false
  const {index,price}=stockOf(p,id)
  const stock=p.basket[id]
  if(sell){
    if(!p.adventure || !price) return false
    p.coins+=price
    if(index>=0) stock.splice(index,1)
  }else if(stock?.length){
    const free=stock.indexOf(0)
    stock.splice(free<0?0:free,1)
  }
  p.journal[id].kept--
  return true
}
