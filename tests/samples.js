// Every role must have a usable simulation cohort in the main sample workspace. Run: node tests/samples.js
const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert');
const c={console,setTimeout,clearTimeout,structuredClone,crypto:require('crypto').webcrypto,window:{},location:{protocol:'file:'}};vm.createContext(c);
vm.runInContext(['content.js','roles.js','scenarios.js','engine.js','service.js','samples.js','seed.js'].map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join('\n')+';this.X={createService,seedDb,ROLES,RESPONSES}',c);
// The code scenario needs the sandbox; a stub is enough to check cohort coverage.
c.runSandbox=async(code,tests)=>({results:tests.map(t=>({name:t[0],ok:true}))});
(async()=>{
  const {createService,seedDb,ROLES,RESPONSES}=c.X;
  for(const r of Object.values(ROLES))for(const i of r.items)for(const f of i.type==='work'?[['note']]:i.fields||[])assert.strictEqual(RESPONSES[i.id]?.[f[0]]?.length,3,i.id+' '+f[0]+' needs three responses');
  const svc=createService({db:await seedDb(),persist:()=>{}}),ctx={};
  await svc.call('login',{email:'owner@northwind.example'},ctx);
  const {rows}=await svc.call('overview',{},ctx);
  for(const role of Object.keys(ROLES)){
    const done=rows.filter(r=>r.roleKey===role&&r.status==='Completed'),s=done.map(r=>r.score).sort((a,b)=>a-b);
    console.log(role.padEnd(10),done.length,'completed, scores',s.join(' '),'| passed',done.filter(r=>r.passed).length);
    assert(done.length>=8,role+' cohort too small');assert(s[0]<50&&s.at(-1)>=80,role+' needs a spread');
  }
  console.log('sample coverage passed');
})().catch(e=>{console.error('FAIL',e.message);process.exitCode=1;});
