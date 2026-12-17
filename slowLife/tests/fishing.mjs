import { strict as assert } from 'node:assert'
import { createServer } from 'vite'
import { Vector3 } from 'three'

const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom',optimizeDeps:{noDiscovery:true}})
try {
  const {Fishing}=await server.ssrLoadModule('/src/fishing.ts')
  const {fresh,loadProgress}=await server.ssrLoadModule('/src/data.ts')
  const {species,places,waters}=await server.ssrLoadModule('/src/collection.ts')
  const env={weather:'sun',wind:6,daylight:1,rain:0,time:{hour:10,sunHeight:.7}}
  const dt=1/60
  const tick=(f,p,frames,falls=true)=>{
    for(let i=0;i<frames;i++) f.update(dt,p,env,i*dt,falls,true)
  }
  const hook=(id,gear=[])=>{
    const events=[],p=fresh()
    p.gear=gear
    const f=new Fishing(event=>events.push(event),()=>{})
    f.stage='bite'
    f.fishId=id
    f.length=species[id].max
    f.weight=species[id].kg
    f.force=species[id].force*1.28
    f.press(true)
    return {f,p,events}
  }
  const oldRecord={count:3,kept:1,length:31,weight:.68}
  globalThis.localStorage={getItem:()=>JSON.stringify({journal:Array(4).fill(oldRecord)})}
  const legacy=loadProgress()
  assert.deepEqual(legacy.journal[3],oldRecord)
  assert.equal(legacy.journal.length,species.length)
  assert.equal(legacy.journal[4].count,0)
  assert.equal(places.length,34)
  assert.equal(species.length,60)
  assert.equal(waters[33].some(f=>f.id===59),true)
  assert.equal(waters[10].some(f=>f.id===0),false)
  assert.equal(legacy.levels[0],0)
  assert.equal(legacy.boat,-1)
  assert.deepEqual(legacy.boats,[0])
  const {boats,launchBoat,buyBoat,openWater,Pilot}=await server.ssrLoadModule('/src/boating.ts')
  {
    const p=fresh()
    p.adventure=true
    p.coins=boats[3].price-1
    assert.equal(buyBoat(p,3),false)
    assert.equal(launchBoat(p,3,[]),false)
    p.coins++
    assert.ok(buyBoat(p,3))
    assert.equal(p.coins,0)
    assert.equal(buyBoat(p,3),false)
    assert.ok(launchBoat(p,3,[]))
    const pilot=new Pilot(),f=new Fishing(()=>{},()=>{})
    for(let i=0;i<60;i++) pilot.steer(p,dt,1,.25,0)
    assert.ok(p.z<6 && p.x>0 && p.heading<0)
    pilot.stop()
    f.aim(p,false)
    assert.equal(f.near,false)
    f.aim(p,true)
    assert.ok(f.valid)
    f.press(true)
    tick(f,p,50)
    f.release(p,new Vector3(p.x,1,p.z),true)
    assert.equal(f.stage,'cast')
    assert.equal(f.origin.x,p.x)
    assert.equal(f.origin.z,p.z)
    assert.ok(openWater(p.place,f.target.x,f.target.z))
    assert.equal(openWater(0,0,15),false)
    for(let i=0;i<400;i++) pilot.steer(p,dt,1,0,0)
    assert.ok(openWater(0,p.x,p.z,boats[p.boat].size))
    assert.equal(pilot.speed,0)
    p.adventure=false
    for(let place=0;place<places.length;place++){
      p.place=place
      for(let id=0;id<boats.length;id++){
        assert.ok(launchBoat(p,id,[]),places[place].name)
        assert.ok(openWater(place,p.x,p.z,boats[id].size))
      }
    }
    assert.deepEqual(p.boats,[0,3])
  }
  const {equip,level,forge,keep,take,stockOf,recipe,loot}=await server.ssrLoadModule('/src/market.ts')
  legacy.adventure=true
  assert.ok(take(legacy,0,true))
  assert.equal(legacy.journal[0].kept,0)
  assert.equal(legacy.journal[0].count,3)
  {
    const p=fresh()
    p.coins=20000
    p.adventure=true
    equip(p,1)
    assert.equal(p.coins,19890)
    assert.equal(forge(p,false,0),undefined)
    for(let i=0;i<4;i++) loot(p,5)
    assert.equal(p.gems[2],1)
    assert.equal(forge(p,false,.99),true)
    const price=recipe(p,false).price, coins=p.coins
    assert.equal(forge(p,false,.99),false)
    assert.equal(level(p),1)
    assert.equal(p.gems[0],2)
    assert.equal(p.coins,coins-price)
    p.gems.fill(100)
    for(let i=1;i<10;i++) assert.ok(forge(p,false,0))
    assert.equal(forge(p,true,0),undefined)
    assert.equal(level(p),10)
    equip(p,0)
    assert.equal(level(p),0)
    equip(p,1)
    assert.equal(level(p),10)
    keep(p,0,0)
    keep(p,0,.35)
    keep(p,0,.65)
    assert.equal(stockOf(p,0).weight,.35)
    assert.ok(take(p,0,true))
    assert.equal(stockOf(p,0).weight,.65)
    assert.ok(take(p,0))
    assert.ok(take(p,0,true))
    assert.equal(take(p,0,true),false)
    assert.equal(p.journal[0].kept,0)
  }
  for(const early of [true,false]){
    const events=[],p=fresh()
    const f=new Fishing(e=>events.push(e),()=>{})
    f.aim(p)
    f.press()
    tick(f,p,46)
    f.release(p,new Vector3())
    for(let i=0;i<1200 && !f.twitch;i++) tick(f,p,1)
    assert.equal(f.stage,'wait')
    assert.ok(f.impact>0)
    if(early){
      f.press()
      assert.equal(f.stage,'ready')
      assert.ok(events.includes('lost'))
      assert.equal(f.impact,0)
    }else{
      for(let i=0;i<300 && f.stage==='wait';i++) tick(f,p,1)
      assert.equal(f.stage,'bite')
      assert.ok(events.filter(e=>e==='nibble').length>=2)
      assert.ok(f.impact>.09)
      f.press()
      assert.equal(f.stage,'fight')
    }
  }
  assert.ok(waters.every(pool=>pool.length>=4))
  for(const fish of species){
    assert.ok(waters.some(pool=>pool.includes(fish)))
    const {f,p}=hook(fish.id)
    for(let i=0;i<3600 && f.stage==='fight';i++) {
      f.holding=f.tension<.38 || (f.holding && f.tension<.64)
      tick(f,p,1)
    }
    assert.equal(f.stage,'caught',fish.name)
    assert.equal(f.result.weight,fish.kg)
  }
  const giant=species.find(s=>s.shape==='croc').id
  {
    const {f,p,events}=hook(giant)
    tick(f,p,245)
    assert.equal(f.stage,'fall')
    f.cancel()
    assert.equal(f.stage,'fall')
    tick(f,p,355)
    assert.equal(f.stage,'ready')
    assert.equal(p.falls,1)
    assert.deepEqual(events.filter(e=>['fall','surface','return'].includes(e)),['fall','surface','return'])
  }
  {
    const {f,p}=hook(giant)
    f.bracing=true
    tick(f,p,245)
    assert.equal(f.stage,'fight')
    assert.ok(f.balance>0 && f.balance<1)
    f.cancel()
    assert.equal(f.stage,'ready')
    assert.equal(p.falls,0)
  }
  for(const [adventure,allow,kg,expected] of [[false,false,110,0],[true,false,110,1],[false,true,99.9,0],[false,true,100,1]]){
    const {f,p}=hook(giant)
    f.weight=kg
    p.adventure=adventure
    tick(f,p,300,allow)
    assert.equal(p.falls,expected)
  }
  {
    const p=fresh(),f=new Fishing(()=>{},()=>{})
    p.adventure=true
    p.bait=1
    p.bigBait=true
    p.yaw=Math.PI
    f.aim(p,true)
    f.press()
    f.release(p,new Vector3(),true)
    assert.equal(p.bait,1)
    p.yaw=0
    f.press()
    tick(f,p,75)
    f.release(p,new Vector3(),true)
    assert.equal(p.bait,0)
    assert.equal(p.bigBait,false)
    assert.ok(f.usedBait)
    tick(f,p,100)
    assert.ok(waters[p.place].some(fish=>fish.id===f.fishId))
  }
  console.log('Passed migration, '+species.length+' species, boats, steering, casting, balance, recovery, release, modes and bait.')
} finally {
  await server.close()
}
