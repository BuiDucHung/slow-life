import { species, places } from './collection'
export { species }
export type Mode = 'dalat' | 'local' | 'creative'
export type Weather = 'sun' | 'mist' | 'rain'
export type Quality = 'low' | 'medium' | 'high'
export type Settings = {
  drink: number
  autoSip: boolean
  autoFish: boolean
  falls: boolean
  radio: boolean
  pet: boolean
  quality: Quality
  sensitivity: number
  volume: number
  hud: boolean
  shake: number
  thirdPerson: boolean
  mode: Mode
  weather: Weather
  hour: number
  wind: number
}
export type RecordEntry = { count: number; kept: number; length: number; weight: number }
export type Progress = {
  x: number; z: number; yaw: number; pitch: number
  place: number; adventure: boolean; coins: number; unlocked: number[]; gear: number[]
  bait: number; bigBait: boolean; grilled: number; falls: number
  journal: RecordEntry[]; door: boolean; lamp: boolean | null
  basket: Record<number,number[]>
  rod: number; levels: number[]; gems: number[]; meals: number; quest: number
  outfit: number; outfits: number[]
  boats: number[]; boat: number; heading: number
  pot: {fish:number;veg:number;bowls:number}
}
export function read<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem('sl1.' + key) || 'null') ?? fallback }
  catch { return fallback }
}
export function write(key: string, data: unknown) {
  try { localStorage.setItem('sl1.' + key, JSON.stringify(data)); return true }
  catch { return false }
}
export function fresh(): Progress {
  return { place:0, adventure:false, coins:0, unlocked:places.flatMap((p,i)=>p.cost?[]:[i]), gear:[],
    boats:[0],boat:-1,heading:0,
    basket:{}, rod:0, levels:[0,-1,-1,-1], gems:[0,0,0,0,0], meals:0, quest:0, outfit:0, outfits:[0],pot:{fish:0,veg:0,bowls:0},
    bait:0, bigBait:false, grilled:0, falls:0, x: 0, z: 16.2, yaw: 0, pitch: -0.12, door: false, lamp: null,
    journal: species.map(() => ({ count: 0, kept: 0, length: 0, weight: 0 })) }
}
export function loadProgress():Progress|null {
  const old=read<Progress|null>('progress',null)
  if(!old || !Array.isArray(old.journal)) return null
  const base=fresh()
  const progress={...base,...old,journal:base.journal.map((r,i)=>({...r,...old.journal[i]}))}
  if(!places[progress.place]) progress.place=0
  return progress
}
export function initialSettings(): Settings {
  const mobile = matchMedia('(pointer: coarse)').matches
  const quality = navigator.hardwareConcurrency < 5 ? 'low' : mobile ? 'medium' : 'high'
  return { shake:matchMedia('(prefers-reduced-motion: reduce)').matches?0:2, thirdPerson:false, drink:0, autoSip:true, autoFish:false, falls:true, radio:false, pet:true, quality, sensitivity: 1, volume: 0.55, hud: true, mode: 'dalat', weather: 'sun',
    hour: 17.2, wind: 9, ...read('settings', {}) }
}
export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v))
export const approach = (v: number, target: number, speed: number, dt: number) =>
  v + (target - v) * (1 - Math.exp(-speed * dt))
export const pad = (n: number) => String(n).padStart(2, '0')
export const clockText = (h: number) => pad(Math.floor(h) % 24) + ':' + pad(Math.floor(h * 60 + 0.00001) % 60)
export const weatherNames = { sun: 'Trời trong', mist: 'Sương mù', rain: 'Mưa nhẹ' }
export const radius = (x: number, z: number) => {
  const a = Math.atan2(z, x)
  return Math.hypot(x / 32, z / 25) + 0.045 * Math.sin(4 * a) + 0.026 * Math.cos(7 * a)
}
export const onDock = (x: number, z: number) => Math.abs(x) < 1.8 && z > 13.8 && z < 27.6
export const inCabin = (x: number, z: number) => Math.abs(x - 8) < 4 && z > 29 && z < 36
export const onPorch = (x: number, z: number) => Math.abs(x - 8) < 4.35 && z > 27.15 && z < 36.2
export function ground(x: number, z: number) {
  const d = (radius(x,z) - 1) * 26
  const rolling = Math.sin(x * 0.22) * Math.cos(z * 0.18) + 0.5 * Math.sin(z * 0.47 + x * 0.13)
  const nearHome = clamp((Math.hypot(x, z - 31) - 17) / 9)
  return Math.min(0.44, d * 0.32) + nearHome * clamp(d / 8) * (1.7 + rolling) + Math.max(0, d - 21) * (0.15 + 0.05 * rolling)
}
export const floorAt = (x: number, z: number) => onDock(x,z) ? 0.61 : onPorch(x,z) ? 0.7 : ground(x,z)
