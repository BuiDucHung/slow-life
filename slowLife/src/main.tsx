import { useEffect, useReducer, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { drinks, equipment, places, waters, reward, requiredLevel } from './collection'
import { equip, forge, gems, level, recipe, rods, stockOf, take, colors, outfits } from './market'
import { Gem, Users, Soup, Shirt, House, Coffee, Compass, Coins, ShoppingBag, Flame, LockKeyhole, Check, Anchor, BookOpen, CloudFog, CloudRain, Eye, EyeOff, Fish, FishSymbol, Hand, Info, Leaf, MapPin,
  Moon, Pause, Play, RotateCcw, Settings2, Smartphone, Sun, Trophy, Volume2, VolumeX, Waves, Wind, X } from 'lucide-react'
import { Game } from './game'
import { boats, ownsBoat } from './boating'
import { Sailboat, Gauge, ShipWheel } from 'lucide-react'
import { clockText, species, weatherNames, type Mode, type Quality, type Weather } from './data'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/600-italic.css'
import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import './style.css'

type Props = { game:Game }
const isTouch = (game:Game) => game.input.touch
function Brand() {
  return <div className="brand">
    <svg className="crest" viewBox="0 0 154 62" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 43H141M37 49H77M84 49H119M60 55H98M41 42l28-22 17 14 14-9 20 17M56 30l9 1 5-3 8 4"/>
      <path d="M75 24a13 13 0 0 1 25 1M87 5v5m14 0-4 4m13 4-6 2M74 9l3 4"/>
      {[25,36,124,134].map((x,i)=><path key={x} transform={'translate('+x+' 43) scale('+(i===1||i===2?1:.68)+')'} d="M0 0v-28m-5 10 5-9 5 9m-13 8 8-11 8 11m-18 7 10-11 10 11"/>)}
      <path d="M11 50h15m102 0h12M48 55h4m54 0h4"/>
    </svg>
    <h1>Slow <i>Life</i></h1>
    <div className="subtitle">Lakeside Fishing Retreat</div>
  </div>
}
function Menu({game:g}:Props) {
  const touch=useRef(isTouch(g))
  return <main className="menu" onPointerDown={e=>{touch.current=e.pointerType==='touch'}}>
    <section className="menuContent">
      <Brand/>
      <nav>
        {g.save && <button className="primary" onClick={()=>g.start(true,touch.current)}><Play/>Tiếp tục</button>}
        <button className={g.save ? '' : 'primary'} onClick={()=>g.save ? g.open('reset') : g.start(false,touch.current)}>
          {g.save ? <RotateCcw/> : <Play/>}Chơi mới
        </button>
        <button onClick={()=>{g.input.touch=touch.current;g.open('travel')}}><Compass/>Điểm câu</button>
        <button onClick={()=>{g.input.touch=touch.current;g.goVillage()}}><House/>Làng ven hồ</button>
        <button onClick={()=>g.open('settings')}><Settings2/>Cài đặt</button>
      </nav>
    </section>
    <footer className="menuFooter">
      <div className="location"><MapPin size={17}/>{places[g.player.place].name}</div>
      <button className="circle" aria-label="Giới thiệu" onClick={()=>g.open('credits')}><Info/></button>
      <button className="circle" aria-label={g.muted?'Bật âm thanh':'Tắt âm thanh'} onClick={()=>g.toggleMute()}>
        {g.muted ? <VolumeX/> : <Volume2/>}
      </button>
    </footer>
  </main>
}
function Panel({game:g,title,children,kind=''}:Props & {title:string;children:ReactNode;kind?:string}) {
  return <div className="overlay">
    <section className={'panel '+kind} role="dialog" aria-label={title}>
      <header><h2>{title}</h2>
        {g.screen!=='catch' && <button className="close" aria-label="Đóng" onClick={()=>g.back()}><X/></button>}
      </header>
      {children}
    </section>
  </div>
}
function Travel({game:g}:Props){
  const p=g.player
  const [adventure,mode]=useState(p.adventure)
  const [spot,pick]=useState(p.place)
  const groups=['Bến cũ','Việt Nam','Thế giới','Huyền thoại']
  const region=(i:number)=>i<10?0:i<19?1:i<26?2:3
  const lock=adventure && level(p)<requiredLevel(spot)
  const cost=adventure && !p.unlocked.includes(spot)?places[spot].cost:0
  return <Panel game={g} title="Chọn điểm câu" kind="travel">
    <div className="tripTop">
      <div className="tabs">{['Thư giãn','Phiêu lưu'].map((title,i)=><button key={i} className={adventure===!!i?'selected':''} onClick={()=>mode(!!i)}>{title}</button>)}</div>
      {adventure?<span><Coins/>{p.coins} xu</span>:<span><Leaf/>Tự do khám phá</span>}
    </div>
    <div className="tabs regions">{groups.map((name,i)=><button className={region(spot)===i?'selected':''} key={name} onClick={()=>pick([0,10,19,26][i])}>{name}</button>)}</div>
    <div className="postcards">{places.map((place,i)=>{
      if(region(i)!==region(spot)) return null
      const count=g.online.players.filter(a=>a.spot===i).length
      const locked=adventure && !p.unlocked.includes(i)
      return <button key={i} aria-pressed={spot===i} className={spot===i?'selected':''} onClick={()=>pick(i)}>
        <img src={'/spot-'+i+'.webp'} alt=""/>
        <strong>{place.name}</strong><small>{place.view}</small>
        {count>0 && <span className="present">{count} online</span>}
        {adventure && level(p)<requiredLevel(i)?<em><LockKeyhole/>Cần +{requiredLevel(i)}</em>:locked?<em><LockKeyhole/>{place.cost} xu</em>:spot===i && <em><Check/></em>}
      </button>
    })}</div>
    <div className="depart">
      <div><b>{places[spot].name} · {waters[spot].length} loài</b>
        <p>{waters[spot].slice().sort((a,b)=>b.rank-a.rank).slice(0,3).map(s=>s.name).join(' · ')}</p>
      </div>
      <button className="solid" disabled={lock||cost>p.coins} onClick={()=>g.travel(spot,adventure)}><Compass/>{lock?'Cần +'+requiredLevel(spot):cost>p.coins?'Thiếu '+(cost-p.coins)+' xu':cost?'Mở và đi · '+cost+' xu':'Đến điểm câu'}</button>
    </div>
    <button className="villageLink" onClick={()=>g.goVillage()}><House/>Về làng · Thợ Kim Hoàn, chợ cá và lẩu</button>
    <p className="small">{adventure?'Câu cá nhận xu để mở điểm mới, mua mồi và nâng cấp. Cá lớn có thể kéo bạn xuống nước.':'Mọi điểm câu và mồi đều miễn phí. Bạn có thể bật tự câu và tắt rơi xuống nước trong Cài đặt.'}</p>
  </Panel>
}
function Boatyard({game:g}:Props){
  const p=g.player,i=g.boatChoice,spec=boats[i],owned=ownsBoat(p,i)
  return <Panel game={g} title="Bến thuyền" kind="boatyard">
    <div className="wallet"><span><Anchor/>{places[p.place].name}</span>
      <span>{p.adventure?<><Coins/>{p.coins.toLocaleString('vi-VN')} xu</>:'Lái thử miễn phí'}</span></div>
    <div className="boatList">{boats.map((b,j)=>
      <button key={j} aria-pressed={i===j} onClick={()=>g.chooseBoat(j)}>
        <Sailboat style={{color:'#'+b.color.toString(16)}}/>{b.name}
        <small>{p.boat===j?'Đang lái':p.boats.includes(j)?<Check aria-label="Đã sở hữu"/>:p.adventure?b.price+' xu':'Lái thử'}</small>
      </button>)}</div>
    <div className="boatStats"><span><Gauge/>{spec.speed} m/s</span><span><Anchor/>Giảm mất trụ {spec.grip}%</span></div>
    <p className="small" role="status">{g.boatNotice||spec.detail}</p>
    {g.aboard?<button className="solid" onClick={()=>g.returnToDock()}><Anchor/>Về bến đổi thuyền</button>:
      owned?<button className="solid" onClick={()=>g.launch()}><ShipWheel/>Lên thuyền</button>:
      <button className="solid" disabled={p.coins<spec.price} onClick={()=>g.purchaseBoat()}><Coins/>{p.coins<spec.price?'Thiếu '+(spec.price-p.coins)+' xu':'Mua thuyền · '+spec.price+' xu'}</button>}
  </Panel>
}
function Shop({game:g}:Props){
  const p=g.player
  const [tab,setTab]=useState(g.shopTab)
  const [charm,setCharm]=useState(false)
  const [note,report]=useState('')
  const n=level(p),r=recipe(p,charm),rod=rods[p.rod]
  const items=species.filter(s=>p.journal[s.id].kept)
  const choose=(i:number)=>{setTab(i);report('')}
  const upgrade=()=>{
    const ok=forge(p,charm)
    if(ok===undefined) return
    g.audio.effect(ok?'land':'lost')
    report(ok?'Thành công! '+rod.name+' +'+level(p):'Chưa thành công. Cần vẫn ở cấp +'+n+'.')
    if(ok && level(p)>=7) g.online.send('upgrade',{level:level(p)})
    setCharm(false)
    g.commit()
  }
  return <Panel game={g} title={['Túi đồ','Tiệm cần câu','Chợ cá','Thợ Kim Hoàn','Tiệm áo'][tab]} kind="shop bazaar">
    <div className="wallet"><span><Anchor/>{rod.name} +{n}</span><span><Coins/>{p.coins.toLocaleString('vi-VN')} xu</span></div>
    <div className="tabs">{['Túi đồ','Cần câu','Bán cá','Kim hoàn','Áo'].map((s,i)=>
      <button key={s} className={tab===i?'selected':''} onClick={()=>choose(i)}>{s}</button>)}</div>
    {!p.adventure && <div className="product"><small>Mở Phiêu lưu để kiếm xu và giao dịch.</small>
      <button disabled={n<requiredLevel(p.place)||(!p.unlocked.includes(p.place)&&places[p.place].cost>p.coins)}
        onClick={()=>g.travel(p.place,true)}>Phiêu lưu{!p.unlocked.includes(p.place)?' · '+places[p.place].cost+' xu':''}</button></div>}
    {note && <div role="status" className="receipt">{note}</div>}
    {tab===0 && <>
      <button className="yardLink" onClick={()=>g.open('boats')}><Sailboat/>Bến thuyền · Mua và lái thuyền</button>
      <div className="options"><label>Dùng mồi lớn {p.adventure && '· Còn '+p.bait}
        <input type="checkbox" disabled={p.adventure && !p.bait} checked={p.bigBait} onChange={()=>g.actionBait()}/>
      </label></div>
      {[...equipment,{name:'5 phần mồi lớn',price:12,detail:'Tăng cơ hội gặp cá hiếm khi quăng xa'}].map(({name,price,detail},i)=>
        <div className="product" key={i}><div>{name}<small>{detail}</small></div>
          <button disabled={!p.adventure||p.gear.includes(i)||price>p.coins} onClick={()=>g.buy(i)}>{p.gear.includes(i)?'Đã trang bị':price+' xu'}</button>
        </div>)}
    </>}
    {(tab===1 || tab===4) && rods.map((s,i)=>{
      const clothes=tab===4,active=(clothes?p.outfit:p.rod)===i,owned=clothes?p.outfits.includes(i):p.levels[i]>=0
      const price=clothes?80*i:s.price
      const color='#'+(clothes?colors[i]:s.color).toString(16)
      return <div className="product" key={s.name}>
        {clothes?<Shirt style={{color}}/>:<svg viewBox="0 0 78 40" className="miniRod"><path d="M6 35 Q52 6 74 6" stroke={color} strokeWidth="4" fill="none"/><path d="m6 35 15 -9" stroke="#a76e3b" strokeWidth="7"/><circle cx="27" cy="29" r="6" fill={color} stroke="#d6a658" strokeWidth="2"/></svg>}
        <div>{clothes?outfits[i]:s.name+(owned?' +'+p.levels[i]:'')}<small>{clothes?'Nhấn V để xem khi mặc':'Tốc độ thu dây +'+Math.round(i*10+Math.max(0,p.levels[i])*4.5)+'% · Giảm sức kéo'}</small></div>
        <button disabled={active||!p.adventure||!owned&&p.coins<price} onClick={()=>{equip(p,i,clothes);g.commit()}}>{active?'Đang dùng':owned?'Trang bị':price+' xu'}</button>
      </div>
    })}
    {tab===2 && <>
      <p className="small">Giá tùy cân nặng và độ hiếm. Bán từng con hoặc giữ lại để góp lẩu. Kỷ lục vẫn ở trong sổ cá.</p>
      {!items.length && <p>Giỏ đang trống. Hãy chọn “Giữ cá” sau khi kéo cá lên bờ.</p>}
      {items.map(s=>{
        const {weight,price}=stockOf(p,s.id)
        return <div className="product" key={s.id}><FishArt id={s.id}/><div>{s.name} × {p.journal[s.id].kept}
          <small>{weight?weight+' kg':price?'Cá từ sổ cũ':'Cá Thư giãn · Dùng để nấu ăn'}</small></div>
          <button disabled={!price||!p.adventure} onClick={()=>{if(take(p,s.id,true)){report('Đã bán '+s.name.toLowerCase()+' · +'+price+' xu');g.commit()}}}>{price?'Bán · '+price+' xu':'Để nấu'}</button>
        </div>
      })}
    </>}
    {tab===3 && <>
      <div className="forge"><Gem/><div>{rod.name} +{n}{n<10?' → +'+(n+1):' · Tối đa'}<small>Thất bại chỉ mất xu và nguyên liệu.</small></div>
        {n<10 && <strong>{r.chance}%</strong>}</div>
      {gems.map((name,i)=><div key={name} className="ingredient"><Gem color={['#1c8b99','#935aaf','#aa6920','#c25066','#468449'][i]}/>{name}<b>{p.gems[i]}{n<10 && r.needs[i]?' / '+r.needs[i]:''}</b></div>)}
      <p className="small">Mỗi lần câu được cá nhận 1 kim cương xanh. Cá quý dễ cho đá tím. Câu thêm {4-p.quest%4} con nhận ngọc, {7-p.quest%7} con nhận đá ngũ sắc.</p>
      {n<10 && <>
        <label className="charm"><input type="checkbox" checked={charm} disabled={!p.gems[4]||n===0} onChange={e=>setCharm(e.target.checked)}/> Dùng bùa may mắn (+15% cơ hội)</label>
        <button className="solid" disabled={!r.can} onClick={upgrade}><Gem/>Nâng cấp · {r.price} xu</button>
      </>}
    </>}
    <button className={tab===3?'done':'solid'} onClick={()=>g.back()}>Xong</button>
  </Panel>
}
function Chat({game:g}:Props){
  const o=g.online
  const [text,change]=useState('')
  const feed=useRef<HTMLDivElement>(null)
  useEffect(()=>{if(feed.current) feed.current.scrollTop=feed.current.scrollHeight},[o.chat])
  return <>
    <div className="feed" ref={feed}>{o.chat.map((s,i)=><div key={i}>{s}</div>)}</div>
    <form className="say" onSubmit={e=>{e.preventDefault();if(text.trim() && o.send('chat',{text})) change('')}}>
      <input placeholder="Nhắn cả phòng…" maxLength={160} value={text} onChange={e=>change(e.target.value)}/><button className="solid">Gửi</button>
    </form>
  </>
}
function Social({game:g}:Props){
  const o=g.online,p=g.player
  const [name,nickname]=useState(o.name)
  const [room,code]=useState(o.room)
  const [tab,select]=useState(g.socialTab)
  const metrics={record:'Cá nặng nhất',count:'Số cá',rare:'Cá quý',coins:'Giàu nhất',weekly:'Cá nặng nhất tuần'}
  const [sort,rank]=useState<keyof typeof metrics>('record')
  return <Panel game={g} title={tab===1?'Bảng xếp hạng':'Hội bạn câu'} kind="social">
    {!o.active?<form onSubmit={e=>{e.preventDefault();o.join(name,room)}}>
      <p>Hẹn bạn bè cùng vào một phòng để câu cá và ăn lẩu. Mỗi phòng tối đa 10 người.</p>
      <label>Tên hiển thị<input value={name} maxLength={18} placeholder="Tên của bạn" onChange={e=>nickname(e.target.value)}/></label>
      <label>Tên phòng<input value={room} maxLength={24} onChange={e=>code(e.target.value)}/></label>
      <p className="small">Dùng BẾN CHUNG hoặc đặt tên phòng riêng rồi chia sẻ tên với bạn bè. Thành tích Phiêu lưu được lưu theo phòng.</p>
      <button className="solid" disabled={!name.trim()||!room.trim()||o.status==='Đang kết nối…'}><Users/>Vào phòng</button>
      {o.status && <p role="status">{o.status}</p>}
    </form>:<>
      <div className="wallet"><span><Users/>{o.room} · {o.players.length}/10</span><button onClick={()=>o.leave()}>Rời phòng</button></div>
      <div className="tabs">{['Đang online','Xếp hạng','Trò chuyện'].map((v,i)=><button key={v} className={tab===i?'selected':''} onClick={()=>select(i)}>{v}</button>)}</div>
      {tab===0 && <>
        {o.players.map(a=>{
          const cost=p.adventure&&!p.unlocked.includes(a.spot)?places[a.spot].cost:0
          const need=p.adventure && requiredLevel(a.spot)>level(p)
          return <div key={a.id} className="product"><div>{a.name}{a.id===o.id?' (bạn)':''} · {rods[a.rod].name} +{a.level}
            <small>{places[a.spot].name} · {a.boat>=0 && boats[a.boat].name+' · '}{a.atTable?'Đang ăn lẩu':a.help?'Gọi phụ kéo':a.stage==='fight'?'Đang kéo cá':a.stage==='wait'?'Đang câu':a.boat>=0?a.seated?'Đã neo':'Đang lái':'Đang ở bến'}</small></div>
            {a.id!==o.id && <button disabled={g.fish.stage!=='ready'||need||cost>p.coins} onClick={()=>a.atTable?g.sitDown():g.travel(a.spot,p.adventure)}>{need?'Cần +'+requiredLevel(a.spot):a.atTable?'Cùng ăn':cost?'Đến · '+cost+' xu':'Đến bến'}</button>}</div>
        })}
        <p className="small">Nhấn G khi đang kéo cá để gọi bạn bè. Đứng gần người đang gọi và nhấn G để phụ kéo.</p>
      </>}
      {tab===1 && <>
        <select aria-label="Hạng mục" value={sort} onChange={e=>rank(e.target.value as keyof typeof metrics)}>
          {Object.entries(metrics).map(([k,title])=><option key={k} value={k}>{title}</option>)}
        </select>
        {!o.rows.length && <p>Chưa có thành tích. Câu cá ở chế độ Phiêu lưu khi đang trong phòng để ghi tên.</p>}
        {[...o.rows].sort((a,b)=>b[sort]-a[sort]).slice(0,20).map((a,i)=>
          <div className="product" key={i}><span>{i+1}. {a.name}</span><b>{a[sort].toLocaleString('vi-VN')} {sort==='record'||sort==='weekly'?'kg':sort==='coins'?'xu':'con'}</b></div>)}
      </>}
      {tab===2 && <Chat game={g}/>}
      {g.fish.stage==='ready' && <button className="solid" onClick={()=>g.sitDown()}><Soup/>Về làng ăn lẩu</button>}
      <button className="done" onClick={()=>g.back()}>Trở lại</button>
    </>}
  </Panel>
}
function MealPanel({game:g}:Props){
  const p=g.player,pot=g.pot
  const pool=species.filter(s=>s.rank<4 && p.journal[s.id].kept>0)
  const [id,pick]=useState(-1)
  const selected=pool.find(s=>s.id===id)??pool[0]
  return <Panel game={g} title="Lẩu cá ven hồ" kind="meal social">
    <div className="wallet"><span><Soup/>{pot.fish} cá · {pot.veg} rau</span><span>{pot.bowls} bát</span></div>
    <p className="small">{g.online.active?'Phòng '+g.online.room:'Bàn riêng · Vào Hội bạn câu để chơi cùng bạn bè'}</p>
    {selected?<select aria-label="Cá góp lẩu" value={selected.id} onChange={e=>pick(+e.target.value)}>{pool.map(s=><option key={s.id} value={s.id}>{s.name} × {p.journal[s.id].kept}</option>)}</select>:<p className="small">Giữ cá từ bậc Quý hiếm trở xuống để góp lẩu.</p>}
    <div className="actions">
      <button disabled={!selected} onClick={()=>g.meal('fish',selected.id)}>Góp cá</button>
      <button disabled={p.adventure&&p.coins<5} onClick={()=>g.meal('veg')}>Góp rau{p.adventure?' · 5 xu':''}</button>
    </div>
    <button className="solid" disabled={!pot.fish||!pot.veg} onClick={()=>g.meal('cook')}><Flame/>Nấu lẩu · 10 bát</button>
    <div className="actions"><button disabled={!pot.bowls} onClick={()=>g.meal('eat')}>Gắp cá</button><button onClick={()=>g.meal('toast')}>Nâng ly rượu</button></div>
    {g.online.active && <Chat game={g}/>}
    <button className="done" onClick={()=>g.back()}>Rời bàn</button>
  </Panel>
}
function Camp({game:g}:Props){
  const choices=species.filter(s=>s.rank<4 && g.player.journal[s.id].kept>0)
  return <Panel game={g} title="Bên lửa trại" kind="pausePanel">
    <button className="solid" onClick={()=>g.lightCamp()}><Flame/>{g.campLit?'Dập lửa':'Nhóm lửa'}</button>
    <p>Nướng một con cá đang giữ · Đã nướng {g.player.grilled}</p>
    {choices.map(f=><button key={f.id} onClick={()=>g.cook(f.id)}>Nướng {f.name.toLowerCase()} ({g.player.journal[f.id].kept})</button>)}
    {!choices.length && <p className="small">Hãy giữ một con cá từ bậc Quý hiếm trở xuống.</p>}
  </Panel>
}
function Settings({game:g}:Props) {
  const s=g.settings
  const [tab,setTab]=useState(0)
  return <Panel game={g} title="Cài đặt" kind="settings">
    <div className="tabs">{['Trải nghiệm','Thời tiết & thời gian','Câu cá'].map((text,i)=>
      <button className={tab===i?'selected':''} key={text} onClick={()=>setTab(i)}>{text}</button>)}</div>
    {!tab ? <div className="options">
      <label>Đồ họa<select value={s.quality} onChange={e=>g.configure({quality:e.target.value as Quality})}>
        <option value="low">Thấp</option><option value="medium">Vừa</option><option value="high">Cao</option>
      </select></label>
      <label>Âm lượng <span>{Math.round(s.volume*100)}%</span><input type="range" value={s.volume} min="0" max="1" step=".01" onChange={e=>g.configure({volume:+e.target.value})}/></label>
      <label>Độ nhạy <span>{s.sensitivity.toFixed(1)}×</span><input type="range" value={s.sensitivity} min=".3" max="2.5" step=".1" onChange={e=>g.configure({sensitivity:+e.target.value})}/></label>
      <label>Độ rung khi câu<select value={s.shake} onChange={e=>g.configure({shake:+e.target.value})}>
        {['Tắt','Nhẹ','Vừa','Mạnh'].map((name,i)=><option key={i} value={i}>{name}</option>)}
      </select></label>
      <label>Góc nhìn thứ ba · V<input type="checkbox" checked={g.aboard?g.third:s.thirdPerson} onChange={e=>g.aboard?g.toggleBoatView():g.configure({thirdPerson:e.target.checked})}/></label>
      <label>Hiện giao diện<input type="checkbox" checked={s.hud} onChange={e=>g.configure({hud:e.target.checked})}/></label>
    </div> : tab===2 ? <div className="options">
      <label><Coffee/>Đồ uống<select value={s.drink} onChange={e=>g.configure({drink:+e.target.value})}>
        {drinks.map((name,i)=><option value={i} key={name}>{name}</option>)}</select></label>
      <label>Nhấp một ngụm khi chờ cá<input type="checkbox" checked={s.autoSip} onChange={e=>g.configure({autoSip:e.target.checked})}/></label>
      <label>Radio Lo-fi<input type="checkbox" checked={s.radio} onChange={e=>g.configure({radio:e.target.checked})}/></label>
      <label>Mèo bên bến<input type="checkbox" checked={s.pet} onChange={e=>g.configure({pet:e.target.checked})}/></label>
      <label>Cho phép rơi xuống nước<input type="checkbox" disabled={g.player.adventure} checked={g.player.adventure || s.falls} onChange={e=>g.configure({falls:e.target.checked})}/></label>
      <label>Tự câu và thả khi ngồi<input type="checkbox" disabled={g.player.adventure} checked={!g.player.adventure && s.autoFish} onChange={e=>g.configure({autoFish:e.target.checked})}/></label>
      {g.player.adventure && <p className="small">Chọn Thư giãn trong Điểm câu để đổi hai tùy chọn cuối.</p>}
    </div> : <div className="options">
      <label>Chế độ<select value={s.mode} onChange={e=>g.configure({mode:e.target.value as Mode})}>
        <option value="dalat">Theo điểm câu</option><option value="local">Vị trí của tôi</option><option value="creative">Tự điều chỉnh</option>
      </select></label>
      {s.mode==='creative' ? <>
        <label>Thời tiết<select value={s.weather} onChange={e=>g.configure({weather:e.target.value as Weather})}>
          {Object.entries(weatherNames).map(([key,val])=><option key={key} value={key}>{val}</option>)}
        </select></label>
        <label>Giờ <span>{clockText(s.hour)}</span><input type="range" value={s.hour} min="0" max="23.9" step=".1" onChange={e=>g.configure({hour:+e.target.value})}/></label>
        <label>Gió <span>{s.wind} km/h</span><input type="range" value={s.wind} min="0" max="36" step="1" onChange={e=>g.configure({wind:+e.target.value})}/></label>
      </> : <>
        <p>{s.mode==='local' ? 'Trình duyệt sẽ hỏi quyền vị trí để lấy thời tiết gần bạn. Nếu từ chối, game dùng thời tiết Đà Lạt.' : 'Đà Lạt dùng thời tiết thực, cập nhật mỗi 15 phút. Các điểm còn lại dùng khung giờ và thời tiết riêng của cảnh.'}</p>
        {g.env.service.denied && <p>Không lấy được vị trí. Đang dùng Đà Lạt.</p>}
        <p className="source">Dữ liệu từ <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></p>
      </>}
    </div>}
    <button className="solid" onClick={()=>g.back()}>Xong</button>
  </Panel>
}
function FishArt({id}:{id:number}) {
  if(id>=52) return <img className="illustration" style={{background:'none'}} src={'/fish-'+id+'.webp'} alt={species[id].name}/>
  if(id>=4) return <div className="illustration specimen" role="img" aria-label={species[id].name} style={{backgroundPosition:((id-4)%8)*100/7+'% '+Math.floor((id-4)/8)*20+'%'}}/>
  return <div className="illustration" role="img" aria-label={species[id].name} style={{backgroundPosition:(id%2?'100%':'0%')+' '+(id>1?'100%':'0%')}}/>
}
function Journal({game:g}:Props) {
  const [local,filter]=useState(true)
  const pool=waters[g.player.place]
  const [id,select]=useState(pool[0].id)
  const entries=g.player.journal
  const entry=entries[id]
  const fish=species[id]
  return <Panel game={g} title="Sổ cá" kind="journal">
    <div className="journalBody">
      <div className="index">
        <p>Đã khám phá {entries.filter(r=>r.count).length} / {species.length} loài</p>
        <div className="tabs"><button className={local?'selected':''} onClick={()=>{filter(true);select(pool[0].id)}}>Tại đây</button><button className={!local?'selected':''} onClick={()=>filter(false)}>Tất cả</button></div>
        <div className="catalog">{(local?pool:species).map(f=><button className={f.id===id?'selected':''} key={f.id} onClick={()=>select(f.id)}>
          <FishSymbol size={19}/>{f.name}<small>{entries[f.id].count || '—'}</small>
        </button>)}</div>
      </div>
      <article>
        <FishArt id={id}/><h3>{fish.name}</h3><i>{fish.latin}</i>
        <p>{fish.note}</p><div className="habitat">{fish.rarity} · {fish.habitat.join(' · ')}</div>
        <div className="stats">
          <div>Đã câu<b>{entry.count}</b></div><div>Giữ lại<b>{entry.kept}</b></div>
          <div>Kỷ lục<b>{entry.count ? entry.length+' cm · '+entry.weight+' kg' : '—'}</b></div>
        </div>
      </article>
    </div>
  </Panel>
}
function Landed({game:g}:Props) {
  const result=g.fish.result!
  const fish=species[result.id]
  return <Panel game={g} title={fish.name} kind="caught">
    <div className="rarity">{fish.rarity} · {places[g.player.place].name}{g.player.adventure && ' · +'+reward(result.id)+' xu'}</div>
    {g.drops.length>0 && <div className="drops"><Gem/>{g.drops.join(' · ')}</div>}
    <FishArt id={result.id}/>
    <div className="stats">
      <div>Chiều dài<b>{result.length} cm</b></div><div>Cân nặng<b>{result.weight.toFixed(2)} kg</b></div>
      <div>Kỷ lục<b>{g.player.journal[result.id].length} cm</b></div>
    </div>
    {result.best && <p className="best"><Trophy size={17}/> Kỷ lục mới</p>}
    <div className="actions"><button onClick={()=>g.resolve(false)}><Waves/>Thả về hồ</button>
      <button className="solid" onClick={()=>g.resolve(true)}><Fish/>Giữ cá</button></div>
  </Panel>
}
function WeatherCard({game:g}:Props) {
  const {time,weather,service}=g.env
  const {report:r}=service
  const preset=g.player.place!==0 && g.settings.mode==='dalat'
  const custom=g.settings.mode==='creative'||preset
  const Icon=weather==='rain'?CloudRain:weather==='mist'?CloudFog:time.sunHeight>0?Sun:Moon
  const stamp=r.stamp ? new Date(r.stamp+r.offset*3600000).toISOString().slice(11,16) : ''
  return <div className="weatherCard">
    <div className="weatherTop"><Icon aria-label={weatherNames[weather]}/><b>{clockText(time.hour)}</b>
      {!custom && <span>{Math.round(r.temperature)}°C</span>}<Wind size={17}/>{Math.round(g.env.wind)} km/h
    </div>
    <div className="weatherMeta">{places[g.player.place].name}{preset?'':custom?' · Tự điều chỉnh':service.local?' · Vị trí của tôi':''} · {custom ? weatherNames[weather] : service.status}
      {!custom && (stamp ? ' · '+stamp : service.status==='Offline' ? ' · Mô phỏng' : '')}
    </div>
    <div className="tripMeta">{g.player.adventure?g.player.coins+' xu':g.automatic?'Tự câu':'Thư giãn'} · {g.player.bigBait || g.fish.usedBait?'Mồi lớn':'Mồi thường'}
      {!isTouch(g) && g.fish.stage==='ready' && ' · F đổi mồi'}</div>
    <div className="tripMeta">{rods[g.player.rod].name} +{level(g.player)}{g.online.active && ' · '+g.online.players.length+' online'}</div>
    {g.aboard && <div className="boatSpeed"><Sailboat/>{boats[g.player.boat].name} · {g.driving?Math.abs(g.pilot.speed).toFixed(1)+' m/s':'Đã neo'}</div>}
  </div>
}
function TouchControls({game:g}:Props) {
  const thumb=useRef<HTMLSpanElement>(null)
  const active=useRef<number|null>(null)
  const f=g.fish
  const move=(e:PointerEvent<HTMLDivElement>)=>{
    if(e.pointerId!==active.current) return
    const rect=e.currentTarget.getBoundingClientRect()
    const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2
    const limit=rect.width*.33
    const scale=Math.max(limit,Math.hypot(dx,dy))
    const stick=g.input.stick
    stick.x=dx/scale
    stick.y=dy/scale
    if(thumb.current) thumb.current.style.transform='translate('+stick.x*limit+'px,'+stick.y*limit+'px)'
  }
  const release=(e:PointerEvent)=>{
    if(e.pointerId!==active.current) return
    active.current=null
    g.input.stick.x=g.input.stick.y=0
    if(thumb.current) thumb.current.style.transform=''
  }
  const action=f.stage==='bite'||f.stage==='wait'?'Giật cần':f.stage==='fight'?'Kéo cá':'Quăng'
  return <>
    <div className="touchTop">
      <button className="circle" aria-label="Hội bạn câu" onClick={()=>g.action('social')}><Users/></button>
      {f.stage==='ready' && <>
        <button className="circle" aria-label="Túi đồ" onClick={()=>g.action('shop')}><ShoppingBag/></button>
        <button className="circle" aria-label="Điểm câu" onClick={()=>g.action('travel')}><Compass/></button>
      </>}
      <button className="circle" aria-label="Sổ cá" onClick={()=>g.open('journal')}><BookOpen/></button>
      <button className="circle" aria-label="Ẩn giao diện" onClick={()=>g.action('hud')}><EyeOff/></button>
      <button className="circle" aria-label="Tạm dừng" onClick={()=>g.open('pause')}><Pause/></button>
    </div>
    {f.stage==='fight' && f.risk && <button className="brace" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);g.touchBrace=true}} onLostPointerCapture={()=>g.touchBrace=false} onPointerUp={()=>g.touchBrace=false} onPointerCancel={()=>g.touchBrace=false}>Giữ trụ</button>}
    {g.seated && (f.stage==='ready'||f.stage==='wait') && <button className="brace" onClick={()=>g.action('sip')}><Coffee/>{drinks[g.settings.drink]}</button>}
    {!g.seated && f.stage==='ready' && <div className="joystick" onPointerDown={e=>{
      active.current=e.pointerId
      e.currentTarget.setPointerCapture(e.pointerId)
      move(e)
    }} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}><span ref={thumb}/></div>}
    <div className="touchActions">
      {f.stage==='ready' && <button className="touchBoat" onClick={()=>g.action(g.aboard?'dock':'boats')}><Sailboat/>{g.aboard?'Về bến':'Bến thuyền'}</button>}
      {g.online.active && (f.stage==='fight'||f.stage==='ready'&&g.call) && <button onClick={()=>g.action('help')}>{g.online.help||g.online.assist?'Dừng hỗ trợ':g.call?'Phụ kéo':'Gọi bạn'}</button>}
      {g.interaction && f.stage==='ready' && <button className="touchInteract" onClick={()=>g.action('interact')}><Hand/>{g.interaction}</button>}
      {f.stage!=='ready' && <button className="touchCancel" onClick={()=>g.action('cancel')}>{f.stage==='fight'?'Buông cần':'Thu dây'}</button>}
      {f.near && f.stage!=='cast' && (f.stage!=='wait'||f.twitch) && <button key="cast" className="cast" onPointerDown={e=>{
        e.currentTarget.setPointerCapture(e.pointerId)
        g.action('press')
      }} onPointerUp={()=>g.action('release')} onPointerCancel={()=>g.action('release')}><FishSymbol/>{action}</button>}
    </div>
  </>
}
function FishingHUD({game:g}:Props) {
  const f=g.fish
  const touch=isTouch(g)
  const hold=touch ? 'Giữ nút Quăng' : 'Giữ chuột trái'
  const messages={
    ready:g.driving?touch?'Dùng cần trái để lái':'W/S tiến lùi · A/D rẽ · R về bến':f.near?hold+' để tích lực':'',
    charge:f.valid ? 'Thả để quăng · '+f.distance.toFixed(1)+' m' : 'Hướng cần ra hồ',
    cast:'Đang quăng cần',wait:f.twitch ? 'Cá rỉa mồi · Chưa giật!' : 'Chờ cá cắn câu…',
    bite:touch ? 'Cá cắn! Nhấn Giật cần' : 'Cá cắn! Nhấn chuột trái',
    fight:f.tension>.78 ? 'Nhả dây!' : f.tension<.24 ? 'Thu dây!' : f.surge ? 'Cá đang vùng mạnh' : 'Giữ để kéo · Nhả để giảm căng',
    fall:f.time<1?'Mất thăng bằng!':f.time<3.2?'Bị câu ngược!':'Đang bơi về bờ…',caught:''
  }
  const label=f.stage==='fight' && f.risk && f.balance<.46 ? 'Sắp ngã! Nhả dây và giữ trụ' :
    f.stage==='fight'||f.stage==='bite'||f.stage==='fall'?messages[f.stage]:g.notice || messages[f.stage]
  return <div className={'fishHud '+f.stage} data-stage={f.stage}>
    {f.stage==='ready' && g.interaction && !touch && <div className="interact"><kbd>E</kbd>{g.interaction}</div>}
    {label && <div className="hint">{label}</div>}
    {g.online.active && f.stage==='fight' && <div className="hint">{g.online.help?'Đang gọi · '+f.helpers+' người phụ kéo':touch?'Gọi bạn hỗ trợ':'G · Gọi bạn phụ kéo'}</div>}
    {g.call && f.stage==='ready' && <div className="hint">{g.online.assist?'Đang phụ kéo':g.call.name+' cần giúp!'}{!touch && ' · G'}</div>}
    {f.stage==='charge' && <div className="track"><span style={{width:f.power*100+'%'}}/></div>}
    {f.stage==='fight' && <>
      {f.risk && <div className="balance">
        <div><Anchor/>Thăng bằng · {Math.round(f.balance*100)}% <b>{f.bracing?'Đang trụ':touch?'Giữ trụ':'Giữ Space'}</b></div>
        <div className="track"><span style={{width:f.balance*100+'%',background:f.balance<.4?'#ff8652':'#9fe2d2'}}/></div>
      </div>}
      <div className="tension" role="meter" aria-label="Độ căng dây" aria-valuenow={Math.round(f.tension*100)}><span style={{left:f.tension*100+'%'}}/></div>
      <div className="track progress"><span style={{width:f.progress*100+'%'}}/></div>
      <div className="small">Đã thu {Math.round(f.progress*100)}%{!touch && ' · Chuột phải để buông cần'}</div>
    </>}
    {!touch && f.stage==='wait' && <div className="small">Chuột phải để thu dây</div>}
  </div>
}
function Hud({game:g}:Props) {
  if(!g.settings.hud) return isTouch(g) ? <button className="reveal" aria-label="Hiện giao diện" onClick={()=>g.action('hud')}><Eye/></button> : null
  return <div className={'hud '+(isTouch(g)?'touch':'')}>
    <WeatherCard game={g}/>
    {(g.wet||g.spray) && <div className={g.wet?'droplets':'droplets spray'}/>}
    {g.fish.stage==='fall'?<FishingHUD game={g}/>:<>
    <div className="crosshair"/>
    {isTouch(g) ? <TouchControls game={g}/> : <>
      <div className="hotkeys">{g.aboard?<><kbd>R</kbd>Về bến</>:<><kbd>T</kbd>Thuyền</>}<kbd>M</kbd>Điểm câu <kbd>B</kbd>Túi đồ <kbd>Tab</kbd>Sổ cá <kbd>L</kbd>Làng <kbd>N</kbd>Online <kbd>V</kbd>Góc nhìn <kbd>Esc</kbd>Menu</div>
      {g.seated && ['ready','wait'].includes(g.fish.stage) ? <div className="movement"><kbd>C</kbd>{drinks[g.settings.drink]}</div> :
        g.fish.stage==='ready' && !g.driving && <div className="movement"><kbd>WASD</kbd> Di chuyển</div>}
    </>}
    <FishingHUD game={g}/></>}
    {!g.storageOK && <div className="storage">Trình duyệt đã chặn lưu tiến trình</div>}
  </div>
}
function Screens({game:g}:Props) {
  switch(g.screen) {
    case 'travel': return <Travel game={g}/>
    case 'boats': return <Boatyard game={g}/>
    case 'social': return <Social game={g}/>
    case 'meal': return <MealPanel game={g}/>
    case 'shop': return <Shop game={g}/>
    case 'camp': return <Camp game={g}/>
    case 'menu': return <Menu game={g}/>
    case 'playing': return <Hud game={g}/>
    case 'settings': return <Settings game={g}/>
    case 'journal': return <Journal game={g}/>
    case 'catch': return <Landed game={g}/>
    case 'pause': return <Panel game={g} title="Tạm dừng" kind="pausePanel">
      <p>{g.env.time.date} · {clockText(g.env.time.hour)} · {weatherNames[g.env.weather]}</p>
      <button className="solid" onClick={()=>g.back()}><Play/>Tiếp tục</button>
      <button onClick={()=>{g.socialTab=0;g.open('social')}}><Users/>Hội bạn câu · Online</button>
      {g.fish.stage==='ready'?<>
        <button onClick={()=>g.goVillage()}><House/>Về làng</button>
        <button onClick={()=>g.open('boats')}><Sailboat/>Bến thuyền</button>
        <button onClick={()=>g.sitDown()}><Soup/>Ăn lẩu</button>
        <button onClick={()=>g.open('travel')}><Compass/>Điểm câu</button>
        <button onClick={()=>g.open('shop')}><ShoppingBag/>Túi đồ</button>
      </>:<p className="small">Thu dây để đổi điểm câu và trang bị.</p>}
      <button onClick={()=>g.open('settings')}><Settings2/>Cài đặt</button>
      <button onClick={()=>g.open('menu')}>Về màn hình chính</button>
      {!isTouch(g) && <p className="small">H ẩn giao diện · E tương tác · C uống · F đổi mồi · Space giữ trụ khi cá lớn kéo · Chuột phải buông cần</p>}
    </Panel>
    case 'reset': return <Panel game={g} title="Chơi mới?">
      <p>Chuyến đi mới sẽ thay thế sổ cá và tiến trình hiện tại trên thiết bị này.</p>
      <div className="actions"><button onClick={()=>g.back()}>Hủy</button><button className="solid" onClick={()=>g.start(false,isTouch(g))}>Chơi mới</button></div>
    </Panel>
    case 'rest': return <div className="rest"><Moon/><h2>Nghỉ bên lò sưởi</h2><button onClick={()=>g.back()}>Thức dậy</button></div>
    case 'credits': return <Panel game={g} title="Slow Life" kind="credits">
      <Leaf/><h3>Lakeside Fishing Retreat</h3>
      <p>{places.length} điểm câu, từ bờ hồ Đà Lạt tới biển khơi. Tìm một chỗ ngồi, uống cà phê và nghe tiếng nước vỗ bến.</p>
      <p><i>Leave the noise behind. Find your own pace.</i></p>
      <p className="source">Đồ họa Three.js · Minh họa OpenAI<br/>Vật liệu <a href="/textures/CREDITS.txt" target="_blank" rel="noreferrer">Poly Haven (CC0)</a> · Thời tiết <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></p>
      <footer>© 2026 Đức Hùng</footer>
    </Panel>
  }
}
function App() {
  const canvas=useRef<HTMLCanvasElement>(null)
  const [game,setGame]=useState<Game>()
  const [error,setError]=useState(false)
  const [,refresh]=useReducer(n=>n+1,0)
  useEffect(()=>{
    try { setGame(new Game(canvas.current!,refresh)) }
    catch(e) { console.error(e); setError(true) }
  },[])
  return <>
    <canvas ref={canvas} aria-label="Hồ câu cá 3D"/>
    {error ? <div className="loading">Không thể mở cảnh 3D. Hãy bật WebGL 2 và tăng tốc phần cứng rồi tải lại trang.</div> :
      game?.ready ? <Screens game={game}/> : <div className="loading"><Brand/><p>Đang chuẩn bị bến câu…</p></div>}
    <div className="portrait"><Smartphone/><h2>Xoay ngang thiết bị</h2><p>Để ngắm trọn mặt hồ và điều khiển cần câu.</p></div>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
