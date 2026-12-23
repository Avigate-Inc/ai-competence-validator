// Multi-user server (Node 18+, no dependencies). Same service layer as the demo, enforced server-side.
const http=require('http'),fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),{spawn}=require('child_process');
const KEY=process.env.ANTHROPIC_API_KEY,MODEL=process.env.MODEL||'claude-sonnet-5-5',PORT=process.env.PORT||3000;
const DATA=process.env.DATA_FILE||path.join(__dirname,'data.json'),SECURE=!!process.env.SECURE_COOKIE;
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');

/* Load the browser core into one context. */
const core={console,setTimeout,clearTimeout,structuredClone,crypto:crypto.webcrypto,window:{},location:{protocol:'file:'}};
vm.createContext(core);
vm.runInContext(['content.js','roles.js','scenarios.js','engine.js','service.js','samples.js','seed.js'].map(read).join('\n')+'\n;this.X={createService,seedDb,emptyDb,AI,SEED_PASSWORD};',core);

/* Candidate code runs in a separate process: no filesystem, no environment, hard timeout. */
core.runSandbox=(code,tests,fn='createRateLimiter')=>new Promise(resolve=>{
  const flag=Number(process.versions.node.split('.')[0])>=23?'--permission':'--experimental-permission';
  const runner="let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const vm=require('vm'),{code,tests,fn}=JSON.parse(s);"+
    "const src=\"'use strict';const assert=(c,m)=>{if(!c)throw new Error(m||'assertion failed')};const out=[];let f;try{f=(function(){\"+code+\"\\n;return \"+fn+\";})()}catch(e){JSON.stringify({error:String(e&&e.message)})}\"+"+
    "\"\\nif(f){\"+tests.map(t=>\"try{(function(\"+fn+\"){\"+t[1]+\"\\n})(f);out.push({name:\"+JSON.stringify(t[0])+\",ok:true})}catch(e){out.push({name:\"+JSON.stringify(t[0])+\",ok:false,msg:String(e&&e.message)})}\\n\").join('')+\"JSON.stringify({results:out})}\";"+
    "let r;try{r=vm.runInContext(src,vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}}),{timeout:2000})}catch(e){r=JSON.stringify({error:String(e.message)})}process.stdout.write(String(r))})";
  const p=spawn(process.execPath,[flag,'--max-old-space-size=64','-e',runner],{env:{},stdio:['pipe','pipe','ignore'],timeout:4000});
  let out='';p.stdout.on('data',d=>{if(out.length<100000)out+=d;});
  p.on('close',()=>{try{resolve(JSON.parse(out));}catch(e){resolve({error:'The code did not finish.'});}});
  p.on('error',()=>resolve({error:'Sandbox unavailable.'}));p.stdin.end(JSON.stringify({code,tests,fn}));
});
if(KEY){
  core.X.AI.mode='server';
  core.askAI=async input=>{
    const messages=typeof input==='string'?[{role:'user',content:input}]:input;
    const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'x-api-key':KEY,'anthropic-version':'2023-06-01','content-type':'application/json'},body:JSON.stringify({model:MODEL,max_tokens:4000,messages})});
    if(!r.ok){console.error('AI',r.status,await r.text());throw new Error('AI request failed');}
    return (await r.json()).content.filter(c=>c.type==='text').map(c=>c.text).join('');
  };
}

const hash=pw=>new Promise((ok,no)=>{const salt=crypto.randomBytes(16);crypto.scrypt(pw,salt,32,(e,k)=>e?no(e):ok(salt.toString('hex')+':'+k.toString('hex')));});
const verify=(pw,stored)=>new Promise((ok,no)=>{const [s,h]=stored.split(':');crypto.scrypt(pw,Buffer.from(s,'hex'),32,(e,k)=>e?no(e):ok(crypto.timingSafeEqual(k,Buffer.from(h,'hex'))));});

async function main(){
  let db,service;
  const persist=()=>{fs.writeFileSync(DATA+'.tmp',JSON.stringify(db),{mode:0o600});fs.renameSync(DATA+'.tmp',DATA);};
  if(fs.existsSync(DATA)){db=JSON.parse(fs.readFileSync(DATA,'utf8'));db.attempts.forEach(t=>t.scoring=false);}
  else{db=process.env.SEED==='1'?await core.X.seedDb({hash}):core.X.emptyDb();persist();}
  service=core.X.createService({db,persist,hash,verify});

  const sessions=new Map(),hits=new Map();
  const limited=(key,max)=>{const now=Date.now(),a=(hits.get(key)||[]).filter(t=>now-t<600000);a.push(now);hits.set(key,a);return a.length>max;};
  // In server mode the page never receives content, answer keys or the service.
  const page=read('index.html').replace(/<!-- core -->[\s\S]*<!-- \/core -->/,'<script src="config.js"></script>');
  const FILES={'/styles.css':'text/css','/sandbox.js':'text/javascript','/ui.js':'text/javascript','/candidate.js':'text/javascript','/org.js':'text/javascript','/app.js':'text/javascript'};
  const HEAD={'x-content-type-options':'nosniff','x-frame-options':'DENY','referrer-policy':'same-origin'};
  const send=(res,code,type,body,extra={})=>{res.writeHead(code,{'content-type':type,...HEAD,...extra});res.end(body);};

  http.createServer((req,res)=>{
    const url=req.url.split('?')[0];
    if(url==='/'||url==='/index.html')return send(res,200,'text/html; charset=utf-8',page);
    if(url==='/config.js')return send(res,200,'text/javascript','window.ACV_SERVER=true;');
    if(FILES[url])return send(res,200,FILES[url],read(url.slice(1)));
    if(url!=='/api/rpc'||req.method!=='POST')return send(res,404,'text/plain','Not found');
    const json=(code,obj,extra)=>send(res,code,'application/json',JSON.stringify(obj),extra);
    if(!/^application\/json/.test(req.headers['content-type']||''))return json(415,{error:'JSON only.'});
    let body='';req.on('data',d=>{body+=d;if(body.length>200000)req.destroy();});
    req.on('end',async()=>{
      try{
        const {op,args}=JSON.parse(body),ip=req.socket.remoteAddress;
        if(['login','register','invitation','verifyCertificate','join'].includes(op)&&limited(ip+op,40))return json(429,{error:'Too many attempts. Wait a few minutes.'});
        const token=/(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie||'')?.[1];
        const s=token&&sessions.get(token),ctx={userId:s&&s.expires>Date.now()?s.userId:null},before=ctx.userId;
        if(['assistant','previewPrompt','studio','submit'].includes(op)&&limited('ai'+(before||ip),120))return json(429,{error:'Too many requests. Wait a few minutes.'});
        const result=await service.call(String(op),args,ctx);
        let extra;
        if(ctx.userId!==before){if(token)sessions.delete(token);const t=ctx.userId?crypto.randomBytes(32).toString('hex'):'';if(t)sessions.set(t,{userId:ctx.userId,expires:Date.now()+12*3600000});
          extra={'set-cookie':'sid='+t+'; HttpOnly; SameSite=Strict; Path=/'+(SECURE?'; Secure':'')+(t?'':'; Max-Age=0')};}
        json(200,{result:result===undefined?null:result},extra);
      }catch(e){
        // Errors thrown inside the vm context carry a status; anything else is logged and hidden.
        if(e&&e.status)return json(e.status,{error:e.message});
        console.error(e);json(500,{error:'Something went wrong on the server.'});
      }
    });
  }).listen(PORT,()=>console.log('http://localhost:'+PORT+(KEY?' · live AI':' · offline scoring')+(process.env.SEED==='1'?' · sample accounts use password '+core.X.SEED_PASSWORD:'')));
}
main();
