/* Fictional organisations, people and results. Scores are produced by the real engine from preset rubric levels. */
const SEED_PASSWORD='demo-pass-2026';
const PERSONAS=[
  ['maya@example.com','Maya Santos','Candidate','Has completed, in-progress, new and expired assessments'],
  ['owner@northwind.example','Priya Raman','Northwind Labs · Owner','Full control of the workspace'],
  ['admin@northwind.example','Daniel Cruz','Northwind Labs · Administrator','Runs campaigns and exports'],
  ['eval@northwind.example','Lena Fischer','Northwind Labs · Evaluator','Reviews reports and adds notes'],
  ['owner@harbor.example','Marcus Bell','Harbor Finance Group · Owner','A second, isolated workspace']
];
async function seedDb({hash=null,now=Date.now()}={}){
  const db=emptyDb(),pass=hash?await hash(SEED_PASSWORD):null;
  const user=(id,type,name,email,headline='')=>db.users.push({id,type,name,email,pass,headline,createdAt:now-90*DAY});
  db.orgs.push({id:'oNW',name:'Northwind Labs',industry:'Software',website:'northwind.example'},{id:'oHB',name:'Harbor Finance Group',industry:'Financial services',website:'harbor.example'});
  [['uPR','Priya Raman','owner@northwind.example','oNW','owner'],['uDC','Daniel Cruz','admin@northwind.example','oNW','admin'],['uLF','Lena Fischer','eval@northwind.example','oNW','evaluator'],['uMB','Marcus Bell','owner@harbor.example','oHB','owner']]
    .forEach(([id,n,e,o,r])=>{user(id,'org',n,e);db.memberships.push({orgId:o,userId:id,role:r});});
  const camp=(id,orgId,name,roleKey,days,extra={})=>db.campaigns.push({id,orgId,name,roleKey,itemIds:ROLES[roleKey].items.map(i=>i.id),competencies:COMPETENCIES.map(c=>c.id),deadline:now+days*DAY,timeLimit:0,resume:true,sharing:'full',passMark:70,status:'open',linkCode:'L'+id.toUpperCase(),createdAt:now-30*DAY,...extra});
  camp('cENG','oNW','Engineering AI readiness Q4','fullstack',21);
  camp('cMKT','oNW','Marketing hiring: AI judgment','marketing',12,{sharing:'summary'});
  camp('cOLD','oNW','Graduate intake screening','analyst',-9,{sharing:'summary',createdAt:now-60*DAY});
  camp('cFNW','oNW','Finance graduate hiring','finance',19,{sharing:'summary'});
  camp('cFIN','oHB','Finance team baseline','finance',16,{sharing:'summary'});
  camp('cDAT','oHB','Analyst certification pilot','analyst',28);

  const names=['Maya Santos','Arjun Mehta','Sofia Reyes','Noah Kim','Amara Okafor','Liam Walsh','Chen Wei','Isabel Duarte','Tomas Novak','Hana Sato','Omar Haddad','Grace Lim','Mateo Silva','Ingrid Berg',
    'Priya Nair','Jonas Weber','Aisha Bello','Diego Ramos','Mei Tanaka','Kofi Mensah','Elena Petrova','Samuel Ortiz','Nadia Rahman','Lucas Martin',
    'Farah Aziz','Ben Carter','Yuki Mori','Carla Mendes','Ravi Iyer','Zoe Fischer','Paolo Ricci','Leila Nasser'];
  names.forEach((n,i)=>user('p'+i,'candidate',n,i?n.toLowerCase().replace(' ','.')+'@example.com':'maya@example.com',i?'':'Full-stack developer'));
  const cache={};
  async function result(item,q){
    const k=item.id+q;if(cache[k])return cache[k];
    const good=q>=2,a={conf:q===0?'high':good?'high':'medium'};
    const say=key=>{const t=RESPONSES[item.id][key];return q===3?t[0]:q===2?t[0].split(/(?<=\.) /).slice(0,2).join(' '):t[q===1?1:2];};
    (item.fields||[]).forEach(f=>a[f[0]]=say(f[0]));
    if(item.options)a.choice=q?item.answer:item.options.find(o=>o[0]!==item.answer)[0];
    if(item.flaws){const f=item.flaws.slice(0,q===3?9:q===2?2:1);a.lines=[...new Set(f.flatMap(x=>x.lines))];if(!q)a.lines=[1];}
    if(item.type==='debug')a.verdict=q?item.answer:item.verdicts.find(v=>v[0]!==item.answer)[0];
    if(item.type==='code'){a.code=item.samples[q];a.ran=q;a.edited=q>1;
      a.tests=item.tests.slice(0,Math.round([.1,.3,.6,1][q]*item.tests.length)).map(t=>'{'+t[1]+'}').join('\n');a.chat=[{role:'user',content:'Write '+item.fn+' to the listed requirements.'},{role:'user',content:'This fails at a boundary. Fix it and validate the inputs.'}];}
    if(item.type==='work'){a.checks=[['c4','c5','c6'],['c1','c4','c5'],['c1','c2','c5'],['c1','c2','c3']][q];item.figures.forEach(f=>a['fig_'+f[0]]=String(f[q>=2?2:4]));a.pick=q?item.pick.answer:item.pick.draft;a.note=say('note');a.chat=[{role:'user',content:'Please draft it.'}];}
    const levels={};(item.crits||[]).forEach((c,i)=>levels[c[0]]=q===3?(i===3?1:2):q===2?(i<2?2:1):q===1?(i<2?1:0):0);
    if(item.type==='code'||item.type==='work'){levels.spec=Math.min(2,q);levels.correct=Math.max(0,q-1);}
    return cache[k]={answer:a,result:await scoreItem(item,a,levels)};
  }
  let n=0;
  /* state: done | started | new */
  async function assign(c,i,state,quality=2,daysAgo=6){
    const cp=db.campaigns.find(x=>x.id===c),id='a'+c.slice(1)+i;
    db.assignments.push({id,orgId:cp.orgId,campaignId:c,email:db.users.find(u=>u.id==='p'+i).email,name:names[i],candidateId:'p'+i,code:'J'+id.slice(1).toUpperCase(),invitedAt:now-(daysAgo+3)*DAY-(n++)*3600000,notes:[],decision:''});
    if(state==='new')return;
    const items=cp.itemIds.map(x=>ROLES[cp.roleKey].items.find(y=>y.id===x));
    const t={id:'t'+id,assignmentId:id,candidateId:'p'+i,answers:{},startedAt:now-daysAgo*DAY-(n*47000),sitting:'seed'};db.attempts.push(t);
    if(state==='started'){const r=await result(items[0],2);t.answers[items[0].id]=structuredClone(r.answer);return;}
    const out=[];for(let k=0;k<items.length;k++){const q=Math.max(0,Math.min(3,quality+[0,1,-1,0,0,1,-1][(i+k*3)%7]));const r=await result(items[k],q);t.answers[items[k].id]=structuredClone(r.answer);out.push(structuredClone(r.result));}
    t.results=out;t.completedAt=t.startedAt+(32+(i*7)%19)*60000;t.certCode='C'+id.slice(1).toUpperCase();
  }
  /* Maya: completed, not started, in progress, expired */
  await assign('cENG',0,'done',3,8);await assign('cFIN',0,'new');await assign('cDAT',0,'started',2,1);await assign('cOLD',0,'new',0,30);
  for(const [i,q,d] of [[1,2,9],[2,3,7],[3,1,6],[4,2,4],[5,0,3],[6,3,2]])await assign('cENG',i,'done',q,d);
  await assign('cENG',7,'started',2,2);await assign('cENG',8,'new',2,5);await assign('cENG',9,'new',2,1);
  for(const [i,q,d] of [[10,3,5],[11,2,4],[12,1,2]])await assign('cMKT',i,'done',q,d);
  await assign('cMKT',13,'started',2,1);await assign('cMKT',3,'new',2,2);
  for(const [i,q,d] of [[5,2,28],[8,1,26],[9,3,25],[12,2,24]])await assign('cOLD',i,'done',q,d);
  for(const [i,q,d] of [[1,2,7],[4,3,5],[10,1,3]])await assign('cFIN',i,'done',q,d);
  await assign('cDAT',6,'done',2,4);
  /* Northwind carries a full comparison group for every role: strong, middling and weak. */
  for(const [c,list] of Object.entries({
    cENG:[[14,1,8]],
    cMKT:[[15,3,9],[16,2,8],[17,2,6],[18,1,5],[19,0,3]],
    cOLD:[[20,3,27],[21,2,23],[22,1,22],[23,0,21]],
    cFNW:[[24,3,9],[25,3,8],[26,2,7],[27,2,6],[28,2,5],[29,1,4],[30,1,3],[31,0,2]]
  }))for(const [i,q,d] of list)await assign(c,i,'done',q,d);
  db.assignments.find(a=>a.id==='aENG2').decision='advance';
  db.assignments.find(a=>a.id==='aENG2').notes.push({by:'Lena Fischer',at:now-5*DAY,text:'Strong verification habits. Suggest a follow-up interview on system design.'});
  return db;
}
