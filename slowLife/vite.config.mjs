import { attachLake } from './server.mjs'
const connect=server=>{ if(server.httpServer) attachLake(server.httpServer) }
export default {
  server:{fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/.scores.local*']}},
  plugins:[{name:'slow-life',configureServer:connect,configurePreviewServer:connect}]
}
