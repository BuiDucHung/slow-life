import { useEffect, useReducer, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, CloudFog, CloudRain, Eye, EyeOff, Fish, FishSymbol, Hand, Info, Leaf, MapPin,
  Moon, Pause, Play, RotateCcw, Settings2, Smartphone, Sun, Trophy, Volume2, VolumeX, Waves, Wind, X } from 'lucide-react'
import { Game } from './game'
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
        <button onClick={()=>g.open('settings')}><Settings2/>Cài đặt</button>
        <button onClick={()=>g.open('credits')}><Info/>Giới thiệu</button>
      </nav>
    </section>
    <footer className="menuFooter">
      <div className="location"><MapPin size={17}/>Đà Lạt, Việt Nam</div>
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
function Settings({game:g}:Props) {
  const s=g.settings
  const [tab,setTab]=useState(0)
  return <Panel game={g} title="Cài đặt" kind="settings">
    <div className="tabs">{['Trải nghiệm','Thời tiết & thời gian'].map((text,i)=>
      <button className={tab===i?'selected':''} key={text} onClick={()=>setTab(i)}>{text}</button>)}</div>
    {!tab ? <div className="options">
      <label>Đồ họa<select value={s.quality} onChange={e=>g.configure({quality:e.target.value as Quality})}>
        <option value="low">Thấp</option><option value="medium">Vừa</option><option value="high">Cao</option>
      </select></label>
      <label>Âm lượng <span>{Math.round(s.volume*100)}%</span><input type="range" value={s.volume} min="0" max="1" step=".01" onChange={e=>g.configure({volume:+e.target.value})}/></label>
      <label>Độ nhạy <span>{s.sensitivity.toFixed(1)}×</span><input type="range" value={s.sensitivity} min=".3" max="2.5" step=".1" onChange={e=>g.configure({sensitivity:+e.target.value})}/></label>
      <label>Hiện giao diện<input type="checkbox" checked={s.hud} onChange={e=>g.configure({hud:e.target.checked})}/></label>
    </div> : <div className="options">
      <label>Chế độ<select value={s.mode} onChange={e=>g.configure({mode:e.target.value as Mode})}>
        <option value="dalat">Đà Lạt thực tế</option><option value="local">Vị trí của tôi</option><option value="creative">Tự điều chỉnh</option>
      </select></label>
      {s.mode==='creative' ? <>
        <label>Thời tiết<select value={s.weather} onChange={e=>g.configure({weather:e.target.value as Weather})}>
          {Object.entries(weatherNames).map(([key,val])=><option key={key} value={key}>{val}</option>)}
        </select></label>
        <label>Giờ <span>{clockText(s.hour)}</span><input type="range" value={s.hour} min="0" max="23.9" step=".1" onChange={e=>g.configure({hour:+e.target.value})}/></label>
        <label>Gió <span>{s.wind} km/h</span><input type="range" value={s.wind} min="0" max="36" step="1" onChange={e=>g.configure({wind:+e.target.value})}/></label>
      </> : <>
        <p>{s.mode==='local' ? 'Trình duyệt sẽ hỏi quyền vị trí để lấy thời tiết gần bạn. Nếu từ chối, game dùng thời tiết Đà Lạt.' : 'Ánh sáng, gió và thời tiết theo giờ thực ở Đà Lạt. Dữ liệu cập nhật mỗi 15 phút.'}</p>
        {g.env.service.denied && <p>Không lấy được vị trí. Đang dùng Đà Lạt.</p>}
        <p className="source">Dữ liệu từ <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></p>
      </>}
    </div>}
    <button className="solid" onClick={()=>g.back()}>Xong</button>
  </Panel>
}
function FishArt({id}:{id:number}) {
  return <div className="illustration" role="img" aria-label={species[id].name} style={{backgroundPosition:(id%2?'100%':'0%')+' '+(id>1?'100%':'0%')}}/>
}
function Journal({game:g}:Props) {
  const [id,select]=useState(0)
  const entries=g.player.journal
  const entry=entries[id]
  const fish=species[id]
  return <Panel game={g} title="Sổ cá" kind="journal">
    <div className="journalBody">
      <div className="index">
        <p>Đã khám phá {entries.filter(r=>r.count).length} / 4 loài</p>
        {species.map((f,i)=><button className={i===id?'selected':''} key={i} onClick={()=>select(i)}>
          <FishSymbol size={19}/>{f.name}<small>{entries[i].count || '—'}</small>
        </button>)}
      </div>
      <article>
        <FishArt id={id}/><h3>{fish.name}</h3><i>{fish.latin}</i>
        <p>{fish.note}</p>
        <div className="stats">
          <div>Đã câu<b>{entry.count}</b></div><div>Giữ lại<b>{entry.kept}</b></div>
          <div>Kỷ lục<b>{entry.count ? entry.length+' cm' : '—'}</b></div>
        </div>
      </article>
    </div>
  </Panel>
}
function Landed({game:g}:Props) {
  const result=g.fish.result!
  const fish=species[result.id]
  return <Panel game={g} title={fish.name} kind="caught">
    <div className="rarity">{fish.rarity}</div>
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
  const custom=g.settings.mode==='creative'
  const Icon=weather==='rain'?CloudRain:weather==='mist'?CloudFog:time.sunHeight>0?Sun:Moon
  const stamp=r.stamp ? new Date(r.stamp+r.offset*3600000).toISOString().slice(11,16) : ''
  return <div className="weatherCard">
    <div className="weatherTop"><Icon aria-label={weatherNames[weather]}/><b>{clockText(time.hour)}</b>
      {!custom && <span>{Math.round(r.temperature)}°C</span>}<Wind size={17}/>{custom ? g.settings.wind : Math.round(r.wind)} km/h
    </div>
    <div className="weatherMeta">{custom?'Tự điều chỉnh':service.local?'Vị trí của tôi':'Đà Lạt'} · {custom ? weatherNames[weather] : service.status}
      {!custom && (stamp ? ' · '+stamp : service.status==='Offline' ? ' · Mô phỏng' : '')}
    </div>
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
  const action=f.stage==='bite'?'Giật cần':f.stage==='fight'?'Kéo cá':'Quăng'
  return <>
    <div className="touchTop">
      <button className="circle" aria-label="Sổ cá" onClick={()=>g.open('journal')}><BookOpen/></button>
      <button className="circle" aria-label="Ẩn giao diện" onClick={()=>g.action('hud')}><EyeOff/></button>
      <button className="circle" aria-label="Tạm dừng" onClick={()=>g.open('pause')}><Pause/></button>
    </div>
    {f.stage==='ready' && <div className="joystick" onPointerDown={e=>{
      active.current=e.pointerId
      e.currentTarget.setPointerCapture(e.pointerId)
      move(e)
    }} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}><span ref={thumb}/></div>}
    <div className="touchActions">
      {g.interaction && f.stage==='ready' && <button className="touchInteract" onClick={()=>g.action('interact')}><Hand/>{g.interaction}</button>}
      {f.stage!=='ready' && <button className="touchCancel" onClick={()=>g.action('cancel')}>{f.stage==='fight'?'Bỏ câu':'Thu dây'}</button>}
      {f.near && !['cast','wait'].includes(f.stage) && <button key="cast" className="cast" onPointerDown={e=>{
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
    ready:f.near ? hold+' để tích lực' : '',
    charge:f.valid ? 'Thả để quăng · '+f.distance.toFixed(1)+' m' : 'Hướng cần ra hồ',
    cast:'Đang quăng cần',wait:f.twitch ? 'Phao đang rung…' : 'Chờ cá cắn câu…',
    bite:touch ? 'Cá cắn! Nhấn Giật cần' : 'Cá cắn! Nhấn chuột trái',
    fight:f.tension>.78 ? 'Nhả dây!' : f.tension<.24 ? 'Thu dây!' : f.surge ? 'Cá đang vùng mạnh' : 'Giữ để kéo · Nhả để giảm căng',
    caught:''
  }
  const label=g.notice || messages[f.stage]
  return <div className={'fishHud '+f.stage} data-stage={f.stage}>
    {f.stage==='ready' && g.interaction && !touch && <div className="interact"><kbd>E</kbd>{g.interaction}</div>}
    {label && <div className="hint">{label}</div>}
    {f.stage==='charge' && <div className="track"><span style={{width:f.power*100+'%'}}/></div>}
    {f.stage==='fight' && <>
      <div className="tension" role="meter" aria-label="Độ căng dây" aria-valuenow={Math.round(f.tension*100)}><span style={{left:f.tension*100+'%'}}/></div>
      <div className="track progress"><span style={{width:f.progress*100+'%'}}/></div>
      <div className="small">Đã thu {Math.round(f.progress*100)}%</div>
    </>}
    {!touch && f.stage==='wait' && <div className="small">Chuột phải để thu dây</div>}
  </div>
}
function Hud({game:g}:Props) {
  if(!g.settings.hud) return isTouch(g) ? <button className="reveal" aria-label="Hiện giao diện" onClick={()=>g.action('hud')}><Eye/></button> : null
  return <div className={'hud '+(isTouch(g)?'touch':'')}>
    <WeatherCard game={g}/>
    <div className="crosshair"/>
    {isTouch(g) ? <TouchControls game={g}/> : <>
      <div className="hotkeys"><kbd>Tab</kbd>Sổ cá <kbd>H</kbd>Ngắm cảnh <kbd>Esc</kbd>Tạm dừng</div>
      {g.fish.stage==='ready' && <div className="movement"><kbd>WASD</kbd> Di chuyển</div>}
    </>}
    <FishingHUD game={g}/>
    {!g.storageOK && <div className="storage">Trình duyệt đã chặn lưu tiến trình</div>}
  </div>
}
function Screens({game:g}:Props) {
  switch(g.screen) {
    case 'menu': return <Menu game={g}/>
    case 'playing': return <Hud game={g}/>
    case 'settings': return <Settings game={g}/>
    case 'journal': return <Journal game={g}/>
    case 'catch': return <Landed game={g}/>
    case 'pause': return <Panel game={g} title="Tạm dừng" kind="pausePanel">
      <p>{g.env.time.date} · {clockText(g.env.time.hour)} · {weatherNames[g.env.weather]}</p>
      <button className="solid" onClick={()=>g.back()}><Play/>Tiếp tục</button>
      <button onClick={()=>g.open('settings')}><Settings2/>Cài đặt</button>
      <button onClick={()=>g.open('menu')}>Về màn hình chính</button>
      {!isTouch(g) && <p className="small">WASD di chuyển · Shift chạy · Space nhảy · E tương tác · Chuột phải thu dây</p>}
    </Panel>
    case 'reset': return <Panel game={g} title="Chơi mới?">
      <p>Chuyến đi mới sẽ thay thế sổ cá và tiến trình hiện tại trên thiết bị này.</p>
      <div className="actions"><button onClick={()=>g.back()}>Hủy</button><button className="solid" onClick={()=>g.start(false,isTouch(g))}>Chơi mới</button></div>
    </Panel>
    case 'rest': return <div className="rest"><Moon/><h2>Nghỉ bên lò sưởi</h2><button onClick={()=>g.back()}>Thức dậy</button></div>
    case 'credits': return <Panel game={g} title="Slow Life" kind="credits">
      <Leaf/><h3>Lakeside Fishing Retreat</h3>
      <p>Một buổi câu cá giữa đồi thông Đà Lạt. Đi dọc bờ hồ, tìm một chỗ ngồi và nghe tiếng nước vỗ bến.</p>
      <p><i>Leave the noise behind. Find your own pace.</i></p>
      <p className="source">Đồ họa Three.js · Minh họa OpenAI<br/>Vật liệu <a href="/textures/CREDITS.txt" target="_blank" rel="noreferrer">Poly Haven (CC0)</a> · Thời tiết <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></p>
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
