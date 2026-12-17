import { WebSocketServer } from 'ws'
import { randomUUID, createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs'

const week=()=>Math.floor((Date.now()+3*86400000+7*3600000)/604800000)
const valid=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
const clean=(s,n)=>typeof s==='string'?s.trim().replace(/\s+/g,' ').slice(0,n):''
const send=(ws,data)=>{ if(ws.readyState===1 && ws.bufferedAmount<65536) ws.send(JSON.stringify(data)) }
export function attachLake(http,file='.scores.local'){
  const wss=new WebSocketServer({noServer:true,maxPayload:2048})
  const rooms=new Map(), board=new Map()
  if(file && existsSync(file)) {
    try { for(const [k,v] of JSON.parse(readFileSync(file,'utf8'))) board.set(k,v) }
    catch { console.warn('Không đọc được bảng xếp hạng') }
  }
  function save(){
    if(!file) return
    try{
      writeFileSync(file+'.tmp',JSON.stringify([...board]))
      renameSync(file+'.tmp',file)
    }catch{ console.warn('Không thể lưu bảng xếp hạng') }
  }
  function upgrade(req,socket,head){
    if(req.url!=='/lake') return
    if(wss.clients.size>=160 || !['http://'+req.headers.host,'https://'+req.headers.host].includes(req.headers.origin)) return socket.destroy()
    wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws))
  }
  http.on('upgrade',upgrade)
  const broadcast=(room,data)=>{ for(const ws of room.players.keys()) send(ws,data) }
  const announce=(room,text)=>broadcast(room,{type:'chat',text})
  const scores=(room)=>{
    const all=[...board.values()].filter(v=>v.room===room.id)
    broadcast(room,{type:'board',rows:all.map(({name,count,rare,record,coins,weekly,date})=>
      ({name,count,rare,record,coins,weekly:date===week()?weekly:0}))})
  }
  wss.on('connection',ws=>{
    let room,score,key,lastCatch=0,chatAt=0
    const p={id:randomUUID(),x:0,z:16.2,yaw:0,spot:0,stage:'ready',level:0,rod:0,outfit:0}
    ws.alive=true
    ws.on('error',()=>ws.terminate())
    ws.on('pong',()=>ws.alive=true)
    ws.on('message',data=>{
      let m
      try{ m=JSON.parse(data.toString()) }catch{ return }
      if(!m || typeof m!=='object') return
      const now=Date.now()
      if(!room){
        const id=clean(m.room,24).toUpperCase(),name=clean(m.name,18)
        if(m.type!=='join'||!name||!id||typeof m.token!=='string'||!/^\w{32}$/.test(m.token)) return ws.close(4000,'Tên hoặc phòng chưa hợp lệ')
        const r=rooms.get(id)??{id,players:new Map(),pot:{fish:0,veg:0,bowls:0}}
        if(r.players.size>=10) return ws.close(4000,'Phòng đã đủ 10 người')
        key=createHash('sha256').update(id+':'+m.token).digest('hex')
        if([...r.players.values()].some(v=>v.name===name)) return ws.close(4000,'Tên đã có trong phòng')
        room=r
        rooms.set(id,room)
        p.name=name
        score=board.get(key)??{room:id,count:0,rare:0,record:0,coins:0,weekly:0}
        score.name=name
        room.players.set(ws,p)
        send(ws,{type:'welcome',id:p.id,pot:room.pot,room:id})
        announce(room,name+' vừa đến bến.')
        scores(room)
        return
      }
      if(m.type==='state'){
        if(![m.x,m.z,m.yaw,m.fx,m.fz].every(n=>Number.isFinite(n)&&Math.abs(n)<10000)
          || !valid(m.spot,33)||!valid(m.level,10)||!valid(m.outfit,3)||!valid(m.rod,3)||!valid(m.fish,59)
          || !['ready','charge','cast','wait','bite','fight','caught','fall'].includes(m.stage)) return
        for(const k of ['x','z','yaw','spot','rod','level','outfit','stage','fx','fz','fish']) p[k]=m[k]
        p.seated=!!m.seated
        p.boat=valid(m.boat,4)?m.boat:-1
        p.heading=Number.isFinite(m.heading)?m.heading:0
        p.speed=Number.isFinite(m.speed)?Math.max(-5,Math.min(12,m.speed)):0
        p.help=!!m.help && p.stage==='fight'
        p.assist=clean(m.assist,36)
        p.atTable=!!m.atTable && p.spot===0
        p.gesture=['eat','toast'].includes(m.gesture)?m.gesture:''
      }else if(m.type==='chat' && now-chatAt>600){
        const text=clean(m.text,160)
        if(text) announce(room,p.name+' · '+text)
        chatAt=now
      }else if(m.type==='catch' && now-lastCatch>4000 && valid(m.rank,6) && Number.isFinite(m.kg) && m.kg>0 && m.kg<=58000){
        lastCatch=now
        if(score.date!==week()){score.weekly=0;score.date=week()}
        score.count++
        score.rare+=Number(m.rank>=3)
        score.record=Math.max(score.record,m.kg)
        score.weekly=Math.max(score.weekly,m.kg)
        if(valid(m.coins,1e9)) score.coins=m.coins
        board.set(key,score)
        if(m.kg>=100 || m.rank>=5) announce(room,p.name+' vừa kéo lên '+m.kg+' kg!')
        scores(room)
        save()
        for(const [peer,v] of room.players) if(v.assist===p.id && v.spot===p.spot && p.help && v.stage==='ready' && Math.hypot(v.x-p.x,v.z-p.z)<9) send(peer,{type:'bonus'})
      }else if(m.type==='coins' && board.has(key) && valid(m.coins,1e9) && score.coins!==m.coins){
        score.coins=m.coins
        scores(room)
        save()
      }else if(m.type==='upgrade' && valid(m.level,10) && m.level>=7){
        announce(room,p.name+' đã cường hóa thành công cần +'+m.level+'!')
      }else if(m.type==='meal'){
        const pot=room.pot
        if(m.action==='fish') pot.fish++
        else if(m.action==='veg') pot.veg++
        else if(m.action==='cook' && pot.fish && pot.veg){ pot.fish--;pot.veg--;pot.bowls+=10 }
        else if(m.action==='eat' && pot.bowls) pot.bowls--
        else if(m.action!=='toast') return
        broadcast(room,{type:'pot',pot,who:p.id,action:m.action})
        announce(room,p.name+' '+({fish:'góp cá vào nồi',veg:'góp rau',cook:'đã nấu xong nồi lẩu!',eat:'vừa gắp cá',toast:'mời cả bàn nâng ly!'}[m.action]))
      }
    })
    ws.on('close',()=>{
      if(!room) return
      room.players.delete(ws)
      if(!room.players.size) rooms.delete(room.id)
      else announce(room,p.name+' đã rời phòng.')
    })
  })
  const sync=setInterval(()=>{
    for(const room of rooms.values()) broadcast(room,{type:'players',players:[...room.players.values()]})
  },125)
  const heartbeat=setInterval(()=>{
    for(const ws of wss.clients){
      if(!ws.alive) ws.terminate()
      else {ws.alive=false;ws.ping()}
    }
  },15000)
  const stop=()=>{
    http.off('close',stop)
    clearInterval(sync)
    clearInterval(heartbeat)
    http.off('upgrade',upgrade)
    for(const ws of wss.clients) ws.terminate()
    wss.close()
  }
  http.once('close',stop)
  return stop
}
