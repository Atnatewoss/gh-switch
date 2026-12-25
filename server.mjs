import {createServer} from 'node:http'
import {randomBytes,createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const {PORT=3030,ORIGIN='http://localhost:'+PORT,GITHUB_CLIENT_ID:client_id,GITHUB_CLIENT_SECRET:client_secret,APP_SLUG:slug}=process.env
const ready=Boolean(client_id&&client_secret&&slug)
const files=new Map(['index.html','style.css','app.js'].map(f=>['/'+f,readFileSync(new URL('./docs/'+f,import.meta.url))]))
const sessions=new Map(), random=()=>randomBytes(32).toString('base64url')
const secure=ORIGIN.startsWith('https:')
if(!secure&&!/^http:\/\/localhost:\d+$/.test(ORIGIN))throw Error('Use HTTPS')
const cookie=secure?'__Host-ghswitch':'ghswitch'
setInterval(()=>{for(const [id,s] of sessions)if(s.until<Date.now())sessions.delete(id)},30000).unref()
async function github(s,path,body){
 const r=await fetch('https://api.github.com'+path,{headers:{Authorization:'Bearer '+s.token,'Content-Type':'application/json'},method:body?'PATCH':'GET',body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error()
 return r.json()
}
async function collect(s,path,key){
 const result=[]
 for(let page=1;;page++){
 const items=(await github(s,path+'?per_page=100&page='+page))[key]
 result.push(...items)
 if(items.length<100)return result
 }
}
function eligible(r){return r.permissions?.admin&&!r.archived&&!r.fork&&!r.disabled&&['private','public'].includes(r.visibility)}
createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'none'")
 const url=new URL(req.url,ORIGIN),path=url.pathname
 const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
 const redirect=Location=>{res.writeHead(302,{Location});res.end()}
 const id=req.headers.cookie?.split('; ').find(c=>c.startsWith(cookie+'='))?.split('=')[1]
 const s=sessions.get(id),active=s?.until>Date.now()
 function bind(value){
 sessions.delete(id)
 const key=random()
 if(value)sessions.set(key,value)
 res.setHeader('Set-Cookie',cookie+'='+(value?key:'')+'; HttpOnly; SameSite=Lax; Path=/'+(secure?'; Secure':'')+(value?'':'; Max-Age=0'))
 }
 try{
 if(req.method==='POST'){
 if(req.headers.origin!==ORIGIN)return send({},403)
 if(path==='/logout'){bind(null);return send({})}
 if(path!=='/change'||!active||!s.token||req.headers['content-type']!=='application/json')return send({},403)
 let raw=''
 for await(const chunk of req){raw+=chunk;if(raw.length>1024)return send({},413)}
 const {id:rid,name,public:pub}=JSON.parse(raw)
 if(typeof pub!=='boolean'||s.allowed?.get(rid)!==name||typeof name!=='string')return send({},403)
 const endpoint='/repos/'+name
 const current=await github(s,endpoint)
 if(!eligible(current)||current.id!==rid||current.full_name!==name||current.private!==pub)return send({},409)
 const updated=await github(s,endpoint,{private:!pub})
 if(updated.id!==rid||updated.private!==!pub)throw Error()
 s.until=Date.now()+1800000
 return send({ok:true})
 }
 if(req.method!=='GET')return send({},405)
 const file=path==='/'?'/index.html':path
 if(files.has(file)){res.setHeader('Content-Type',({'html':'text/html','css':'text/css','js':'text/javascript'})[file.split('.')[1]]+'; charset=utf-8');return res.end(files.get(file))}
 const redirect_uri=ORIGIN+'/callback'
 if(path==='/login'&&ready){
 const state=random(),verifier=random()
 bind({state,verifier,until:Date.now()+600000})
 return redirect('https://github.com/login/oauth/authorize?'+new URLSearchParams({client_id,redirect_uri,state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'}))
 }
 if(path==='/callback'&&ready){
 const code=url.searchParams.get('code')
 if(!active||!code||!s.state||url.searchParams.get('state')!==s.state)return redirect('/?error')
 sessions.delete(id)
 const reply=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams({client_id,client_secret,redirect_uri,code,code_verifier:s.verifier}),signal:AbortSignal.timeout(15000)})
 const {access_token:token}=await reply.json()
 if(!token)return redirect('/?error')
 bind({token,until:Date.now()+1800000})
 return redirect('/')
 }
 if(path==='/install'&&ready)return redirect('https://github.com/apps/'+encodeURIComponent(slug)+'/installations/new')
 if(path==='/session'){
 if(!active||!s.token)return send({ready})
 const rows=[]
 for(const inst of await collect(s,'/user/installations','installations')){
 if(inst.suspended_at)continue
 for(const r of await collect(s,'/user/installations/'+inst.id+'/repositories','repositories')){
 if(eligible(r))rows.push({id:r.id,name:r.full_name,public:!r.private,language:r.language,stars:r.stargazers_count,updated_at:Date.parse(r.updated_at),created_at:Date.parse(r.created_at)})
 }}
 s.allowed=new Map(rows.map(r=>[r.id,r.name]))
 s.until=Date.now()+1800000
 return send({ready,rows})
 }
 send({},404)
 }catch{if(path==='/callback')return redirect('/?error');send({error:true},502)}
}).listen(Number(PORT),'127.0.0.1',()=>console.log('GH Switch at '+ORIGIN))
