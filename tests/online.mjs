import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { existsSync, unlinkSync } from 'node:fs'
import WebSocket from 'ws'
import { attachLake } from '../server.mjs'

const file=join(tmpdir(),'slow-life-'+randomUUID()+'.local')
const http=createServer()
let stop=attachLake(http,file)
http.listen(0,'127.0.0.1')
await once(http,'listening')
const host='127.0.0.1:'+http.address().port
async function enter(name,room='Bến'){
  const ws=new WebSocket('ws://'+host+'/lake',{origin:'http://'+host})
  const got=[]
  ws.on('message',buf=>got.push(JSON.parse(buf.toString())))
  await once(ws,'open')
  const send=(type,data)=>ws.send(JSON.stringify({type,...data}))
  const until=async(type,test=()=>true)=>{
    for(let n=0;n<100;n++){
      const msg=got.find(m=>m.type===type && test(m))
      if(msg) return msg
      await new Promise(done=>setTimeout(done,20))
    }
    assert.fail(name+' waiting for '+type)
  }
  send('join',{name,room,token:name.charAt(0).repeat(32)})
  const {id}=await until('welcome')
  return {until,send,id,got,ws}
}
try{
  const a=await enter('An'),b=await enter('Binh'),c=await enter('Chi','Đảo')
  await a.until('players',m=>m.players.length===2)
  await c.until('players',m=>m.players.length===1)
  b.send('chat',{text:'Lẩu nhé!'})
  await a.until('chat',m=>m.text.includes('Lẩu'))
  const state={x:0,z:16.2,yaw:0,fx:0,fz:6,rod:1,level:4,spot:4,outfit:1,fish:30}
  a.send('state',{...state,z:10,boat:3,heading:1.2,seated:true,stage:'fight',help:true})
  await b.until('players',m=>m.players.some(p=>p.id===a.id && p.help && p.boat===3 && p.heading===1.2 && p.seated))
  b.send('state',{...state,stage:'ready',assist:a.id})
  await a.until('players',m=>m.players.some(p=>p.assist===a.id))
  a.send('catch',{kg:160,rank:4,coins:92})
  await b.until('bonus')
  await b.until('board',m=>m.rows[0]?.record===160)
  a.send('meal',{action:'fish'})
  await b.until('pot',m=>m.pot.fish===1)
  b.send('meal',{action:'veg'})
  b.send('meal',{action:'cook'})
  await a.until('pot',m=>m.pot.bowls===10 && !m.pot.fish)
  a.send('meal',{action:'eat'})
  await b.until('pot',m=>m.pot.bowls===9)
  assert.ok(!c.got.some(m=>m.type==='pot'||m.text?.includes('Lẩu')||m.rows?.length))
  b.ws.close()
  await a.until('players',m=>m.players.length===1)
  stop()
  stop=attachLake(http,file)
  const d=await enter('Dung')
  const {rows}=await d.until('board')
  assert.equal(rows[0].count,1)
  assert.equal(rows[0].weekly,160)
  assert.equal(rows[0].name,'An')
  console.log('Passed WebSocket rooms, chat, helpers, hotpot, disconnect and saved rankings.')
} finally {
  stop()
  http.close()
  if(existsSync(file)) unlinkSync(file)
}
