import { approach, clamp, pad, read, write, type Settings, type Weather } from './data'

type Report = {
  stamp: number; temperature: number; humidity: number; apparent: number
  wind: number; direction: number; cloud: number; rain: number
  weather: Weather; offset: number; sunrise: number; sunset: number; isDay: boolean
}
const defaultReport: Report = {
  stamp: 0, temperature: 19, humidity: 71, apparent: 18, wind: 7, direction: 135,
  cloud: 0.2, rain: 0, weather: 'sun', offset: 7, sunrise: 5.6, sunset: 17.75, isDay: true
}
const parseHour = (v: string) => Number(v.slice(11,13)) + Number(v.slice(14,16)) / 60
export class WeatherService {
  report = read<Report>('weather', defaultReport)
  status = 'Offline'
  local = false
  denied = false
  private running = false
  private request = 0
  private updated = 0
  private coords?: GeolocationCoordinates
  private controller?: AbortController

  async change(mode: Settings['mode']) {
    this.controller?.abort()
    const id = ++this.request
    this.denied = this.local = this.running = false
    this.coords = undefined
    this.report = read('weather', defaultReport)
    this.status = 'Offline'
    if (mode === 'creative') return
    if (mode === 'local') {
      this.status = 'Đang định vị'
      this.running = true
      try {
        const pos = await new Promise<GeolocationPosition>((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {timeout: 8000, maximumAge: 300000}))
        if (id !== this.request) return
        this.coords = pos.coords
        this.local = true
        this.report = { ...defaultReport, offset: -new Date().getTimezoneOffset() / 60 }
      } catch {
        if (id !== this.request) return
        this.denied = true
      }
    }
    this.running = false
    await this.fetchReport()
  }
  refresh() {
    if (!this.running && Date.now() - this.updated >= 900000) void this.fetchReport()
  }
  private async fetchReport() {
    const id = this.request
    this.running = true
    this.status = 'Đang cập nhật'
    const params = new URLSearchParams({
      latitude: (this.coords?.latitude ?? 11.9404).toFixed(3),
      longitude: (this.coords?.longitude ?? 108.4583).toFixed(3),
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,is_day',
      daily: 'sunrise,sunset', timezone: 'auto', forecast_days: '1'
    })
    const controller = this.controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 8500)
    try {
      const res = await fetch('https://api.open-meteo.com/v1/forecast?' + params, { signal: controller.signal })
      if (!res.ok) throw Error('Weather')
      const json = await res.json()
      if (id !== this.request) return
      const c = json.current
      const rain = Math.max(c.precipitation, c.rain, c.weather_code >= 51 ? 0.18 : 0)
      const report: Report = {
        temperature: c.temperature_2m, apparent: c.apparent_temperature, humidity: c.relative_humidity_2m,
        cloud: c.cloud_cover / 100, wind: c.wind_speed_10m, direction: c.wind_direction_10m, rain,
        weather: rain > 0 ? 'rain' : c.weather_code >= 45 || c.relative_humidity_2m >= 96 ? 'mist' : 'sun',
        offset: json.utc_offset_seconds / 3600, sunrise: parseHour(json.daily.sunrise[0]),
        sunset: parseHour(json.daily.sunset[0]), stamp: Date.now(), isDay: !!c.is_day
      }
      if (Object.values(report).some(v => typeof v !== 'string' && typeof v !== 'boolean' && !Number.isFinite(v))) throw Error('Invalid data')
      this.report = report
      if (!this.local) write('weather', report)
      this.status = 'Live'
    } catch {
      if (id === this.request) this.status = 'Offline'
    } finally {
      clearTimeout(timer)
      if (id === this.request) { this.updated = Date.now(); this.running = false }
    }
  }
}

export class TimeManager {
  date = ''
  hour = 17
  sunHeight = 0.2
  update(report: Report, override?: number) {
    const time = new Date(Date.now() + report.offset * 3600000)
    this.date = pad(time.getUTCDate()) + '/' + pad(time.getUTCMonth() + 1) + '/' + time.getUTCFullYear()
    this.hour = override ?? time.getUTCHours() + time.getUTCMinutes()/60 + time.getUTCSeconds()/3600
    const dayLength = report.sunset - report.sunrise
    const elapsed = (this.hour - report.sunrise + 24) % 24
    this.sunHeight = elapsed <= dayLength ? Math.sin(Math.PI * elapsed / dayLength)
      : -Math.sin(Math.PI * (elapsed - dayLength) / (24 - dayLength))
  }
}

export class EnvironmentController {
  service = new WeatherService()
  time = new TimeManager()
  weather: Weather = 'sun'
  wind = 6
  direction = 1
  rain = 0
  mist = 0.12
  cloud = 0.16
  wetness = 0
  daylight = 1
  warmth = 0.85
  altitude = 0.22
  sunX = 0.45
  sunZ = -0.8
  update(s: Settings, menu: boolean, dt: number) {
    const r = this.service.report
    const custom = s.mode === 'creative'
    this.time.update(custom || menu ? defaultReport : r, menu ? 17.05 : custom ? s.hour : undefined)
    this.weather = menu ? 'sun' : custom ? s.weather : r.weather
    const blend = (a: number,b: number) => approach(a,b,1.2,dt)
    this.wind = blend(this.wind, menu ? 6 : custom ? s.wind : r.wind)
    this.direction = blend(this.direction, (custom ? 130 : r.direction) * Math.PI/180)
    this.rain = blend(this.rain, this.weather === 'rain' ? (custom ? 0.64 : clamp(0.38 + r.rain * 0.14)) : 0)
    this.mist = blend(this.mist, this.weather === 'mist' ? 1 : 0.08 + this.rain * 0.5)
    this.cloud = blend(this.cloud, menu ? 0.18 : custom ? s.weather === 'sun' ? 0.15 : 0.84 : r.cloud)
    this.wetness = blend(this.wetness, clamp(this.rain + (custom || menu ? 0 : Math.max(0, r.humidity - 75) * 0.012)))
    const elevation = this.time.sunHeight
    this.altitude = blend(this.altitude, elevation)
    this.daylight = blend(this.daylight, clamp((elevation + 0.18) * 3.6))
    this.warmth = blend(this.warmth, clamp(1.23 - Math.abs(elevation) * 2.1) * (1 - 0.7 * this.cloud))
    const angle = (this.time.hour - 12) * Math.PI/12
    this.sunX = blend(this.sunX, Math.sin(angle) * 0.66)
    this.sunZ = blend(this.sunZ, -0.67 + 0.07 * Math.cos(angle))
  }
}
