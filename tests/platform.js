// Permissions, tenant isolation, attempt rules and the real server. Run: node tests/platform.js
const {spawn}=require('child_process'),path=require('path'),fs=require('fs'),assert=require('assert'),os=require('os');
const PORT=3977,DATA=path.join(os.tmpdir(),'acv-test-'+process.pid+'.json');
let n=0;const ok=(c,m)=>{assert(c,m);n++;};
function client(){let cookie='';const call=async(op,args,headers={})=>{const r=await fetch('http://localhost:'+PORT+'/api/rpc',{method:'POST',headers:{'content-type':'application/json',cookie,...headers},body:JSON.stringify({op,args})});
  const set=r.headers.get('set-cookie');if(set)cookie=set.split(';')[0];const d=await r.json();return {status:r.status,...d};};
  call.ok=async(op,args)=>{const r=await call(op,args);assert(r.status===200,op+' -> '+r.status+' '+r.error);return r.result;};return call;}
const denied=async(c,op,args,status,m)=>{const r=await c(op,args);ok(r.status===status,m+' (got '+r.status+' '+(r.error||'')+')');};

(async()=>{
  const server=spawn(process.execPath,[path.join(__dirname,'..','server.js')],{env:{PATH:process.env.PATH,PORT,DATA_FILE:DATA,SEED:'1'},stdio:['ignore','pipe','inherit']});
  try{
    await new Promise((res,rej)=>{server.stdout.on('data',d=>/localhost/.test(d)&&res());server.on('exit',()=>rej(new Error('server exited')));});
    const P='demo-pass-2026',login=async email=>{const c=client();await c.ok('login',{email,password:P});return c;};
    const owner=await login('owner@northwind.example'),admin=await login('admin@northwind.example'),evalr=await login('eval@northwind.example'),other=await login('owner@harbor.example'),maya=await login('maya@example.com'),anon=client();

    // nothing secret is served
    for(const f of ['content.js','roles.js','service.js','seed.js','samples.js','scenarios.js','engine.js','data.json','server.js','../server.js']){const r=await fetch('http://localhost:'+PORT+'/'+f);ok(r.status===404,f+' is not served');}
    const html=await (await fetch('http://localhost:'+PORT+'/')).text();ok(!/content\.js|seed\.js/.test(html),'page does not load answer keys');
    await denied(anon,'overview',{},401,'anonymous blocked');
    await denied(anon,'login',{email:'maya@example.com',password:'wrong-password'},401,'wrong password');
    await denied(anon,'__proto__',{},404,'unknown op');
    ok((await maya('overview',{},{'content-type':'text/plain'})).status===415,'cross-site form posts rejected');

    // portals are separate
    await denied(maya,'overview',{},403,'candidate cannot open organisation data');
    await denied(owner,'myAssessments',{},403,'organisation cannot use candidate operations');

    // tenant isolation
    const nw=await owner.ok('overview'),hb=await other.ok('overview');
    ok(nw.campaigns.length===4&&hb.campaigns.length===2,'each organisation sees its own campaigns');
    const hbIds=new Set(hb.rows.map(r=>r.id));ok(!nw.rows.some(r=>hbIds.has(r.id)),'no shared candidate records');
    const hbDone=hb.rows.find(r=>r.status==='Completed');
    for(const [op,args] of [['report',{id:hbDone.id}],['campaign',{id:hb.campaigns[0].id}],['invite',{campaignId:hb.campaigns[0].id,emails:'x@y.com'}],['addNote',{id:hbDone.id,text:'x'}],['saveCampaign',{id:hb.campaigns[0].id,status:'closed'}],['withdraw',{id:hbDone.id}]])
      await denied(owner,op,args,404,'cross-tenant '+op+' is not found');
    // one candidate, two sponsors: each sees only its own record
    const mn=nw.rows.filter(r=>r.email==='maya@example.com'),mh=hb.rows.filter(r=>r.email==='maya@example.com');
    ok(mn.length===2&&mh.length===2,'each sponsor sees only its own assignments for a shared candidate');

    // roles
    const doneRow=nw.rows.find(r=>r.status==='Completed');
    await evalr.ok('report',{id:doneRow.id});await evalr.ok('addNote',{id:doneRow.id,text:'Looks solid',decision:'advance'});n++;
    await denied(evalr,'saveCampaign',{name:'x',roleKey:'finance',itemIds:['fin-A']},403,'evaluator cannot create');
    await denied(evalr,'invite',{campaignId:'cENG',emails:'a@b.com'},403,'evaluator cannot invite');
    await denied(evalr,'canExport',{},403,'evaluator cannot export');
    await denied(evalr,'inviteMember',{email:'n@b.com',role:'evaluator'},403,'evaluator cannot manage team');
    ok((await evalr.ok('campaign',{id:'cENG'})).rows.every(r=>!r.code),'evaluator does not get invitation codes');
    await admin.ok('canExport');
    await denied(admin,'inviteMember',{email:'n@b.com',role:'admin'},403,'admin cannot invite admins');
    await denied(admin,'setMember',{userId:'uPR',role:'remove'},403,'admin cannot remove owner');
    await denied(owner,'setMember',{userId:'uPR',role:'evaluator'},409,'owner cannot demote self');

    // candidate sharing rules
    const mine=await maya.ok('myAssessments');
    ok(['Completed','Not Started','In Progress','Expired'].every(s=>mine.some(a=>a.status===s)),'all four statuses present');
    ok((await maya.ok('report',{id:'aENG0'})).scenarios.length===12,'full sharing includes review');
    await denied(maya,'report',{id:'aENG1'},404,"cannot read another candidate's report");
    await owner.ok('saveCampaign',{id:'cENG',sharing:'summary'});
    ok(!(await maya.ok('report',{id:'aENG0'})).scenarios,'summary sharing hides answers and keys');
    await owner.ok('saveCampaign',{id:'cENG',sharing:'none'});
    await denied(maya,'report',{id:'aENG0'},403,'sharing none hides results');
    ok((await maya.ok('myAssessments')).find(a=>a.id==='aENG0').result===null,'no score leaks in the list');

    // campaign, invitation and a full attempt on the server
    const camp=(await admin.ok('saveCampaign',{name:'Test',roleKey:'fullstack',itemIds:['A','C','H'],deadline:Date.now()+86400000,sharing:'full'})).id;
    const inv=await admin.ok('invite',{campaignId:camp,emails:'New Person <new@example.com>\nbad\nnew@example.com'});
    ok(inv.added.length===1&&inv.skipped.length===2,'invite validates and de-duplicates');
    await denied(maya,'join',{code:inv.added[0].code},403,'personal invitation is bound to its email');
    const nu=client();await nu.ok('register',{type:'candidate',name:'New Person',email:'new@example.com',password:'long-enough-pw'});
    ok((await nu.ok('myAssessments')).length===0,'registering with an invited email alone reveals nothing');
    const {id}=await nu.ok('join',{code:inv.added[0].code});
    await denied(nu,'start',{id,sitting:'s'},400,'consent required');
    await nu.ok('start',{id,consent:true,sitting:'s'});
    const at=await nu.ok('attempt',{id,sitting:'s'});
    ok(!/"(answer|optionScore|expected|crits|flaws|errors|replies)"/.test(JSON.stringify(at.items)),'attempt payload has no answer keys');
    await nu.ok('save',{id,itemId:'A',patch:{choice:'r2',why:'Generic 401 and 15 minute expiry meet the requirements.',chat:[{role:'user',content:'forged'}],ran:99},sitting:'s'});
    const saved=(await nu.ok('attempt',{id,sitting:'s'})).answers.A;ok(saved.choice==='r2'&&!saved.chat&&!saved.ran,'server-managed evidence cannot be forged');
    await denied(nu,'save',{id,itemId:'B1',patch:{},sitting:'s'},404,'scenario outside the campaign');
    await nu.ok('assistant',{id,itemId:'C',text:'write it',sitting:'s'});
    const code="function createRateLimiter(limit,windowMs){if(!Number.isInteger(limit)||limit<1)throw new RangeError('x');const h=new Map();const live=(k,now)=>(h.get(k)||[]).filter(t=>now-t<windowMs);return{allow(k,now){const a=live(k,now);const ok=a.length<limit;if(ok)a.push(now);h.set(k,a);return ok},sweep(now){for(const k of [...h.keys()]){const a=live(k,now);a.length?h.set(k,a):h.delete(k)}},size(){return h.size}}}";
    await nu.ok('save',{id,itemId:'C',patch:{code,tests:"const r=createRateLimiter(1,1000);r.allow('a',0);assert(r.allow('a',1000));"},sitting:'s'});
    await nu.ok('save',{id,itemId:'H',patch:{code:"function priceOrder(items,coupon,now){let s=0;for(const i of items){if(!Number.isInteger(i.qty)||i.qty<1||!Number.isInteger(i.price)||i.price<0)throw new RangeError('x');s+=i.price*i.qty}if(coupon&&(coupon.percent<0||coupon.percent>100))throw new RangeError('p');return s-(coupon&&s>=coupon.minSubtotal&&now<coupon.expiresAt?Math.round(s*coupon.percent/100):0)}",tests:"assert(priceOrder([{price:1000,qty:1}],{percent:10,minSubtotal:1000,expiresAt:5},0)===900);"},sitting:'s'});
    await nu.ok('submit',{id,sitting:'s'});
    const rep=await nu.ok('report',{id}),C=rep.scenarios.find(s=>s.item.id==='C');
    ok(C.result.hidden.results.every(t=>t.ok),'server sandbox runs hidden tests: '+JSON.stringify(C.result.hidden));
    ok(C.result.mutation.caught.some(m=>m.ok),'server sandbox runs mutation tests');
    const H=rep.scenarios.find(x=>x.item.id==='H');
    ok(H.result.hidden.results.every(t=>t.ok)&&H.result.mutation.caught.some(m=>m.ok),'server sandbox runs the second coding task: '+JSON.stringify(H.result.hidden));
    ok(rep.summary.comp.length===7&&rep.summary.overall>0,'scored');
    await denied(nu,'save',{id,itemId:'A',patch:{choice:'r1'},sitting:'s'},409,'no edits after submit');
    ok((await admin.ok('report',{id})).scenarios.length===3,'sponsor sees the report');
    await denied(other,'report',{id},404,'other organisation does not');

    // hostile code stays inside the sandbox
    const nu2=client();const link=(await admin.ok('campaign',{id:camp})).campaign.linkCode;
    await nu2.ok('register',{type:'candidate',name:'H',email:'h@example.com',password:'long-enough-pw'});
    const h=(await nu2.ok('join',{code:link})).id;await nu2.ok('start',{id:h,consent:true,sitting:'h'});
    await nu2.ok('save',{id:h,itemId:'C',patch:{code:"function createRateLimiter(){return this.constructor.constructor('return process')().exit()}"},sitting:'h'});
    await nu2.ok('submit',{id:h,sitting:'h'});
    ok((await nu2.ok('report',{id:h})).scenarios[1].result.hidden.results?.every(t=>!t.ok)!==false,'escape attempt fails');
    await owner.ok('overview');n++;

    // one sitting, unmeasured competencies, team onboarding
    const one=(await admin.ok('saveCampaign',{name:'One',roleKey:'finance',itemIds:['fin-B1'],resume:false,deadline:Date.now()+86400000,sharing:'summary'}));
    const l2=(await admin.ok('campaign',{id:one.id})).campaign.linkCode,o=(await nu.ok('join',{code:l2})).id;
    await nu.ok('start',{id:o,consent:true,sitting:'first'});
    await denied(nu,'attempt',{id:o,sitting:'second'},410,'one-sitting campaign cannot be reopened');
    await nu.ok('submit',{id:o,sitting:'second'});
    const s=(await nu.ok('report',{id:o})).summary;ok(s.comp.some(c=>c.score===null),'unmeasured competencies are not scored as zero');
    const t=(await owner.ok('inviteMember',{email:'joiner@northwind.example',role:'evaluator'})).code;
    await denied(client(),'register',{type:'org',name:'J',email:'someone@else.com',password:'long-enough-pw',teamCode:t},400,'team code bound to email');
    const j=client();await j.ok('register',{type:'org',name:'J',email:'joiner@northwind.example',password:'long-enough-pw',teamCode:t});
    ok((await j.ok('session')).role==='evaluator','joined with invited role');
    const fresh=client();await fresh.ok('register',{type:'org',name:'Z',email:'z@newco.com',password:'long-enough-pw',orgName:'NewCo'});
    ok((await fresh.ok('overview')).rows.length===0,'a new organisation starts empty');
    await owner.ok('setMember',{userId:(await j.ok('session')).id,role:'remove'});
    await denied(j,'overview',{},401,'removed member loses access');
    await maya.ok('logout');await denied(maya,'myAssessments',{},401,'logout ends the session');
    ok(!/long-enough-pw|demo-pass/.test(fs.readFileSync(DATA,'utf8')),'passwords are stored hashed');
    console.log(n+' checks passed');
  }finally{server.kill();try{fs.unlinkSync(DATA);}catch(e){}}
})().catch(e=>{console.error('FAIL',e.message);process.exitCode=1;});
