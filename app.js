/* API client, router, application shells and public pages. */
const S={user:null,catalog:null,ai:false,server:!!window.ACV_SERVER};
let api, shown=0;
const DBKEY='acv2-db-r3', USERKEY='acv2-user';

async function makeApi(){
  if(S.server){
    api=async(op,args)=>{const r=await fetch('api/rpc',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({op,args})});const d=await r.json().catch(()=>({}));if(!r.ok){const e=new Error(d.error||'The server could not be reached. Try again.');e.status=r.status;throw e;}return d.result;};
    return;
  }
  const store={get:k=>{try{return localStorage.getItem(k);}catch(e){return null;}},set:(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}}};
  let db=null;try{db=JSON.parse(store.get(DBKEY));}catch(e){}
  if(!db||!db.users){db=await seedDb();store.set(DBKEY,JSON.stringify(db));}
  db.attempts.forEach(t=>t.scoring=false);
  const service=createService({db,persist:()=>store.set(DBKEY,JSON.stringify(db))});
  const ctx={userId:store.get(USERKEY)||null};
  api=async(op,args)=>{const r=await service.call(op,args,ctx);store.set(USERKEY,ctx.userId||'');return r===undefined?r:JSON.parse(JSON.stringify(r));};
}
const refreshUser=async()=>{S.user=await api('session');};
const act=fn=>async e=>{e&&e.preventDefault&&e.preventDefault();const b=e&&(e.submitter||e.currentTarget);const btn=b&&b.tagName==='BUTTON'?b:null;
  if(btn){if(btn.dataset.busy)return;btn.dataset.busy=1;btn.setAttribute('aria-busy','true');}
  try{await fn(e);}catch(err){toast(err.message||'Something went wrong.',true);}finally{if(btn){delete btn.dataset.busy;btn.removeAttribute('aria-busy');}}};
const go=h=>{if(location.hash==='#'+h)route();else location.hash=h;};
function view(html){const m=$('#app');m.oninput=null;m.innerHTML=html;m.removeAttribute('aria-busy');}

/* ---------- shells ---------- */
const NAV={candidate:[['c-home','Assessments','clipboard'],['c-history','Results','award'],['c-profile','Profile','user']],
  org:[['o-home','Overview','home'],['o-campaigns','Campaigns','clipboard'],['o-candidates','Candidates','users'],['o-analytics','Analytics','chart']],
  orgAdmin:[['o-studio','Scenario builder','layers'],['o-team','Team','team'],['o-settings','Settings','settings']]};
const BRAND='<span class="logo" aria-hidden="true">'+icon('check')+'</span><span>AI Competence Validator</span>';
const initials=n=>n.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase();
function shell(kind,current){
  document.body.className='shell-'+kind;
  const u=S.user,h=$('#chrome'),home=u?(u.type==='org'?'o-home':'c-home'):'home';
  const link=([k,l,i])=>'<a href="#'+k+'"'+(k===current?' aria-current="page"':'')+'>'+icon(i)+'<span>'+l+'</span></a>';
  if(kind==='run'){h.innerHTML='<div class="runbar"><a class="brand" href="#c-home">'+BRAND+'</a><span class="run-name" id="runName"></span><span class="timer" id="clock" hidden></span><span id="saved" class="saved" aria-live="polite">Saved</span><button class="btn secondary sm" id="exit">Save and exit</button></div>';
    $('#exit').onclick=act(async()=>{await flush();const id=R?.id;stopRun();toast('Progress saved');go(id?'c-assessment-'+id:'c-home');});return;}
  if(kind==='public'){h.innerHTML='<div class="topbar"><a class="brand" href="#home">'+BRAND+'</a><nav class="pub-nav"><a href="#method"'+(current==='method'?' aria-current="page"':'')+'>How scoring works</a><a href="#signin"'+(current==='signin'?' aria-current="page"':'')+'>Sign in</a><a class="btn sm" href="#signup-org">Get started</a></nav></div>';return;}
  const userBox='<div class="userbox"><span class="avatar">'+esc(initials(u.name))+'</span><span class="user-meta"><b>'+esc(u.name)+'</b><span>'+(u.type==='org'?esc(u.org.name)+' · '+ROLE_NAME[u.role]:esc(u.email))+'</span></span><button class="icon-btn" id="out" title="Sign out" aria-label="Sign out">'+icon('logout')+'</button></div>';
  if(kind==='candidate'){h.innerHTML='<div class="topbar"><a class="brand" href="#'+home+'">'+BRAND+'</a><nav class="app-nav">'+NAV.candidate.map(link).join('')+'</nav>'+userBox+'</div>';}
  else{const admin=NAV.orgAdmin.filter(([k])=>k!=='o-studio'||u.perms.includes('studio'));
    h.innerHTML='<a class="brand" href="#'+home+'">'+BRAND+'</a><div class="org-name">'+esc(u.org.name)+'</div><nav class="side-nav">'+NAV.org.map(link).join('')+'<span class="nav-group">Workspace</span>'+admin.map(link).join('')+'</nav>'+userBox;}
  $('#out').onclick=act(async()=>{await api('logout');S.user=null;picks.clear();F={...F0};go('signin');});
}

/* ---------- public pages ---------- */
let demo={sel:[],shown:false};
const DEMO_CODE=`// Draft: "Secure password reset. Ready to deploy."
const token = Math.random().toString(36).slice(2);
await db.query('UPDATE users SET reset_token = $1 WHERE email = $2',
  [token, email]);
await mail.send(email, resetLink(token));`;
const Pub={};
Pub.home=async()=>{
  view(`<section class="hero"><div><h1>Assess how people review and verify AI-assisted work</h1><p class="lead">Practical, role-based assessments for developers, marketers, finance and data analysts. Every score is backed by the evidence behind it.</p>
   <div class="row"><a class="btn lg" href="#signup-org">Create organisation account</a><a class="btn secondary lg" href="#signin">Sign in</a></div>${S.server?'':'<p class="hint">Explore with sample accounts from the sign-in page.</p>'}</div>
   <div class="panel sample-q"><span class="kpi-label">Sample question</span><h2>Which line should block this release?</h2><div id="demo">${codeBlock(DEMO_CODE,{click:true,sel:demo.sel,cls:demo.shown?n=>n===2?'hit':demo.sel.includes(n)?'false':'':null})}</div><p class="small" aria-live="polite">${demo.shown?(demo.sel.includes(2)?'<b class="ok-text">Correct.</b> ':'<b class="error-text">Line 2.</b> ')+'Math.random() is predictable, so reset tokens can be guessed, and the token never expires.':'<span class="muted">Select a line.</span>'}</p></div></section>
  <section class="features">${[['clipboard','Run campaigns','Choose a role and questions, then invite candidates by email or code and track completion.'],['compare','Compare candidates','See scores across seven competencies and the answers behind every point.'],['award','Issue certificates','Candidates keep verifiable results in one account across organisations.']].map(([i,t,d])=>'<div>'+icon(i,'feature-ic')+'<h3>'+t+'</h3><p>'+d+'</p></div>').join('')}</section>
  <section class="evidence"><h2>Why it matters</h2><div class="kpis">${[['65%','of committed code is AI-generated or AI-assisted'],['76%','of developers generate code faster than they can check it'],['39%','always check AI code before committing, down from 48%']].map(([v,l])=>'<div><span class="kpi-value">'+v+'</span><span class="kpi-label">'+l+'</span></div>').join('')}</div><p class="hint">Survey of 1,026 developers and engineering managers, November 2026. <a href="https://www.sonarsource.com/blog/state-of-code-developer-survey-report-2027/">Sonar, State of Code 2027</a> (vendor survey).</p></section>`);
  $('#demo').onclick=e=>{const b=e.target.closest('[data-line]');if(!b)return;demo={sel:[+b.dataset.line],shown:true};Pub.home();};
};
let pending=null;
const afterAuth=async()=>{await refreshUser();
  if(S.user.type==='candidate'&&pending){const code=pending;pending=null;try{const r=await api('join',{code});toast('Assessment added');return go('c-assessment-'+r.id);}catch(e){toast(e.message,true);}}
  pending=null;go(S.user.type==='org'?'o-home':'c-home');};
const authCard=(title,body,foot)=>'<div class="auth"><div class="auth-card"><h1>'+title+'</h1>'+body+'</div>'+(foot?'<p class="auth-foot">'+foot+'</p>':'')+'</div>';
Pub.signin=async()=>{
  view(authCard('Sign in',`<form id="lf" class="form">${field('email','Email','type="email" required autocomplete="username"')}${S.server?field('password','Password','type="password" required autocomplete="current-password"'):''}<button class="btn block">Sign in</button></form>`+
    (S.server?'':`<div class="demo-accounts"><p class="kpi-label">Demo accounts</p>${PERSONAS.map(p=>`<button class="persona" data-email="${p[0]}"><span class="avatar">${esc(initials(p[1]))}</span><span><b>${esc(p[1])}</b><span class="small muted">${esc(p[2])}</span></span>${icon('arrow')}</button>`).join('')}<p class="hint">Demo data stays in this browser. <button class="link" id="reset">Reset demo data</button></p></div>`),
    'No account? <a href="#signup-candidate">Candidate</a> · <a href="#signup-org">Organisation</a>'));
  $('#lf').onsubmit=act(async()=>{await api('login',{email:$('#email').value,password:$('#password')?.value});await afterAuth();});
  $$('.persona').forEach(b=>b.onclick=act(async()=>{await api('login',{email:b.dataset.email});await afterAuth();}));
  $('#reset')&&($('#reset').onclick=async()=>{if(!await confirmBox({title:'Reset demo data?',text:'Your changes in this browser will be replaced with the original sample data.',ok:'Reset',danger:true}))return;try{localStorage.removeItem(DBKEY);localStorage.removeItem(USERKEY);}catch(e){}location.hash='signin';location.reload();});
};
function signup(type,opts={}){
  const org=type==='org';
  view(authCard(org?(opts.team?'Join '+esc(opts.org):'Create an organisation account'):'Create a candidate account',`<form id="rf" class="form">
  ${org&&!opts.team?field('orgName','Organisation name','required autocomplete="organization"')+field('industry','Industry','placeholder="Optional"'):''}
  ${field('name','Full name','required autocomplete="name"')}${field('email',org?'Work email':'Email','type="email" required autocomplete="email" value="'+esc(opts.email||'')+'"'+(opts.email?' readonly':''))}
  ${S.server?field('password','Password','type="password" minlength="8" required autocomplete="new-password"','At least 8 characters.'):'<p class="hint">Demo: no password needed. Do not enter real personal details.</p>'}
  <button class="btn block">Create account</button></form>`,(org?'Taking an assessment? <a href="#signup-candidate">Create a candidate account</a>':'Hiring or training? <a href="#signup-org">Create an organisation account</a>')+' · <a href="#signin">Sign in</a>'));
  $('#rf').onsubmit=act(async()=>{await api('register',{type,name:$('#name').value,email:$('#email').value,password:$('#password')?.value,orgName:$('#orgName')?.value,industry:$('#industry')?.value,teamCode:opts.team});toast('Account created');await afterAuth();});
}
Pub.signup=async kind=>signup(kind==='org'?'org':'candidate');
Pub.join=async code=>{
  let i;try{i=await api('invitation',{code});}catch(e){return view(authCard('Invitation not found','<p class="muted">'+esc(e.message)+'</p><a class="btn block" href="#signin">Sign in</a>'));}
  if(i.kind==='team')return go('team-'+code);
  const u=S.user,c=i.campaign,min=i.outline.reduce((s,x)=>s+x.minutes,0);
  view(authCard(esc(c.name),'<p class="muted">'+esc(i.org)+' has invited you to an assessment.</p>'+dl([['Role',esc(c.role)],['Questions',i.outline.length+', about '+min+' minutes'],['Deadline',day(c.deadline)],['Results you will see',SHARING[c.sharing]]])+(i.email?'<p class="hint">Invitation for '+esc(i.email)+'</p>':'')+
    (u?.type==='candidate'?'<button class="btn block" id="accept">Add to my assessments</button>':u?'<div class="notice">You are signed in to an organisation account. Sign out and use a candidate account to continue.</div>':'<div class="stack"><a class="btn block" href="#signup-candidate">Create candidate account</a><a class="btn secondary block" href="#signin">Sign in</a></div>')));
  if(!u)pending=code;
  $('#accept')&&($('#accept').onclick=act(async()=>{const r=await api('join',{code});toast('Assessment added');go('c-assessment-'+r.id);}));
};
Pub.team=async code=>{
  let i;try{i=await api('invitation',{code});}catch(e){return view(authCard('Invitation not found','<p class="muted">'+esc(e.message)+'</p>'));}
  if(S.user)return view(authCard('Sign out first','<p class="muted">Team invitations create a new organisation account.</p>'));
  signup('org',{team:code,org:i.org,email:i.email});
};
Pub.verify=async code=>{
  try{const c=await api('verifyCertificate',{code});view(authCard('Certificate verified','<p class="ok-text small">'+icon('check')+' This certificate is valid.</p>'+dl([['Name',esc(c.name)],['Role',esc(c.role)],['Score',c.score+'/100 · '+c.band],['Issued by',esc(c.org)],['Date',day(c.date)],['Code','<code>'+esc(c.code)+'</code>']])));}
  catch(e){view(authCard('Certificate not found','<p class="muted">'+esc(e.message)+'</p>'));}
};
Pub.method=async()=>view(header('How scoring works',{sub:'Every point comes from a named check that reviewers can inspect.'})+
  '<div class="cols-3">'+[['Automatic checks','Choices, flagged lines, verdicts, figures and code are checked against answer keys and hidden tests.'],['Verification','Candidates\' own tests run against deliberately broken versions. In other roles, a limited set of checks must expose planted errors.'],['Written answers','Graded against a rubric with quoted evidence. Without the grading service, keyword matching is used and marked provisional.']].map(([t,d])=>panel(t,'<p class="small">'+d+'</p>')).join('')+'</div>'+
  '<div class="cols-2">'+panel('Competency weights',tableOf([['Competency'],['Weight','num']],S.catalog.competencies.fullstack.map(c=>'<tr><td>'+esc(c.name)+'</td><td class="num">'+c.weight+'%</td></tr>'))+'<p class="hint">Competencies a campaign does not cover are left out and the remaining weights rescaled.</p>',{cls:'flush'})+
  panel('Bands and limits',dl([['Expert','85 and above'],['Proficient','70–84'],['Developing','50–69'],['Emerging','Below 50']])+'<p class="small muted">Weights and pass marks are design choices. A pilot should compare grades with expert graders and test fairness before results inform hiring.</p>')+'</div>');

/* ---------- router ---------- */
const SECTION={assessment:'c-home',result:'c-history',review:'c-history',campaign:'o-campaigns',new:'o-campaigns',report:'o-candidates',compare:'o-candidates'};
async function route(){
  const h=location.hash.slice(1)||'home',turn=++shown;
  if(R&&h!=='c-take-'+R.id){try{await flush();}catch(e){}stopRun();}
  $('#app').setAttribute('aria-busy','true');
  const portal=h.match(/^([co])-([a-z]+)(?:-(.+))?$/);
  try{
    if(portal){
      const [,p,page,arg]=portal,want=p==='c'?'candidate':'org',V=p==='c'?Candidate:Org;
      if(!S.user){toast('Sign in to continue.');return go('signin');}
      if(S.user.type!==want)return go(S.user.type==='org'?'o-home':'c-home');
      if(!V[page])return go(p+'-home');
      if(page==='take'&&R)return;
      shell(page==='take'?'run':want,SECTION[page]||p+'-'+page);
      if(page!=='take')view('<div class="loading"><div class="spinner"></div></div>');
      await V[page](arg);
    }else{
      const m=h.match(/^([a-z]+)(?:-(.+))?$/)||[],page=Pub[m[1]]?m[1]:'home';
      if(S.user&&(page==='signin'||page==='home'||page==='signup'))return go(S.user.type==='org'?'o-home':'c-home');
      shell(S.user&&page!=='verify'&&page!=='join'?(S.user.type==='org'?'org':'candidate'):'public',page);
      await Pub[page](m[2]);
    }
    document.title=($('#app h1')?.textContent||'')+(($('#app h1')?.textContent)?' · ':'')+'AI Competence Validator';
  }catch(e){
    if(turn!==shown)return;
    if(e.status===401){S.user=null;return go('signin');}
    view(empty('This page could not be loaded',e.message||'Unknown error','<a class="btn secondary" href="#home">Go to start</a>'));
  }
}
addEventListener('hashchange',()=>{route();scrollTo(0,0);});
(async()=>{
  try{
    await makeApi();await refreshUser();S.catalog=await api('catalog');S.ai=(await api('status')).ai;await route();
    if(!S.server)initAI().then(()=>{if(AI.mode!=='offline'){S.ai=true;if(!R&&/^#o-studio/.test(location.hash))route();}});
  }catch(e){view(empty('The app could not start',e.message));}
})();
