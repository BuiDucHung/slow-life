import { read, write } from './data'
import type { Stage } from './fishing'

export type Angler={
  id:string;name:string;x:number;z:number;yaw:number;spot:number;rod:number;level:number;outfit:number
  stage:Stage;seated:boolean;fx:number;fz:number;fish:number;help:boolean;assist:string;atTable:boolean;gesture:string
  boat:number;heading:number;speed:number
}
export type Score={name:string;record:number;coins:number;count:number;rare:number;weekly:number}
export type Meal='fish'|'veg'|'cook'|'eat'|'toast'
const empty=()=>({fish:0,veg:0,bowls:0})
export class Online {
  private socket?:WebSocket
  id=''
  name=read('name','')
  room=read('room','BẾN CHUNG')
  status=''
  players:Angler[]=[]
  rows:Score[]=[]
  chat:string[]=[]
  pot=empty()
  help=false
  assist=''
  gesture=''
  get active(){ return !!this.id && this.socket?.readyState===WebSocket.OPEN }
  get peers(){return this.players.filter(p=>p.id!==this.id)}
  constructor(private message:(s:string)=>void,private bonus:()=>void,private celebrate:(a:Meal)=>void){}
  join(name:string,room:string){
    if(!name.trim() || !room.trim()) return
    this.leave()
    this.name=name.trim()
    this.room=room.trim()
    this.status='Đang kết nối…'
    const ws=this.socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/lake')
    const timeout=window.setTimeout(()=>{if(!this.active) ws.close()},6500)
    ws.onopen=()=>{
      if(ws!==this.socket) return
      const token=read('guest','') || Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
      write('guest',token)
      this.send('join',{name:this.name,room:this.room,token})
    }
    ws.onmessage=e=>{
      if(ws!==this.socket) return
      const m=JSON.parse(e.data)
      switch(m.type){
        case 'welcome':
          clearTimeout(timeout)
          this.id=m.id
          this.room=m.room
          this.pot=m.pot
          this.status=''
          write('name',this.name)
          write('room',this.room)
          break
        case 'players': this.players=m.players; break
        case 'board': this.rows=m.rows; break
        case 'bonus': this.bonus(); break
        case 'pot':
          this.pot=m.pot
          if(m.who===this.id) this.celebrate(m.action)
          break
        case 'chat':
          this.chat=[...this.chat.slice(-39),m.text]
          this.message(m.text)
          break
      }
    }
    ws.onclose=e=>{
      clearTimeout(timeout)
      if(ws!==this.socket) return
      this.leave()
      this.status=e.code===4000?e.reason:'Mất kết nối. Bạn vẫn có thể câu một mình.'
      this.message(this.status)
    }
  }
  send(type:string,data:object={}){
    if(this.socket?.readyState!==WebSocket.OPEN) return false
    this.socket.send(JSON.stringify({...data,type}))
    return true
  }
  leave(){
    this.socket?.close()
    this.socket=undefined
    this.id=this.status=this.assist=''
    this.players=[]
    this.rows=[]
    this.chat=[]
    this.help=false
    this.pot=empty()
  }
}
