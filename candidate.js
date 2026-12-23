/* Candidate portal. */
const Candidate={};
const limitText=c=>c.timeLimit?c.timeLimit+' min':'None';
const actionFor=a=>a.status==='Not Started'?['c-assessment-'+a.id,'Start','btn sm']:a.status==='In Progress'?['c-assessment-'+a.id,'Resume','btn sm']
  :a.status==='Completed'&&a.campaign.sharing!=='none'?['c-result-'+a.id,'View results','btn secondary sm']:['c-assessment-'+a.id,'Details','btn ghost sm'];

let cFilter='All',showCode=false;
Candidate.home=async()=>{
  const list=await api('myAssessments');
  const tabs=['All','Not Started','In Progress','Completed','Expired'],n=t=>t==='All'?list.length:list.filter(a=>a.status===t).length;
  const order={'In Progress':0,'Not Started':1,'Completed':2,'Expired':3};
  const shown=list.filter(a=>cFilter==='All'||a.status===cFilter).sort((a,b)=>order[a.status]-order[b.status]||(a.campaign.deadline||0)-(b.campaign.deadline||0));
  view(header('Assessments',{actions:'<button class="btn secondary" id="codeBtn">'+icon('plus')+'Add with code</button>'})+
  `<form class="code-form${showCode?'':' hidden'}" id="joinForm"><label for="code">Invitation code</label><div class="row"><input id="code" placeholder="e.g. JFIN0" autocomplete="off" required><button class="btn">Add</button></div></form>
  <div class="tabs" role="tablist">${tabs.map(t=>`<button role="tab" data-tab="${t}" aria-selected="${t===cFilter}">${t}<span>${n(t)}</span></button>`).join('')}</div>
  ${shown.length?'<div class="list">'+shown.map(a=>{const [h,l,c]=actionFor(a);
    const meta=a.status==='Completed'?'Completed '+day(a.completedAt):a.status==='Expired'?'Closed '+day(a.campaign.deadline):'Due '+day(a.campaign.deadline);
    return `<div class="list-row"><div class="list-main"><a class="list-title" href="#${h}">${esc(a.campaign.name)}</a><span class="muted small">${esc(a.org)} · ${esc(a.campaign.role)} · ${a.campaign.itemCount} questions</span></div>
    <div class="list-meta">${badge(a.status)}<span class="small muted">${meta}</span>${a.status==='In Progress'?'<span class="small muted">'+a.answered+' of '+a.campaign.itemCount+' answered</span>':''}${a.result?'<span class="small">Score <b>'+a.result.overall+'</b></span>':''}</div>
    <a class="${c}" href="#${h}">${l}</a></div>`;}).join('')+'</div>'
   :list.length?empty('No '+cFilter.toLowerCase()+' assessments',''):empty('No assessments yet','When an organisation invites you, open the link they sent or add it with the invitation code.','<button class="btn" id="codeBtn2">Add with code</button>')}`);
  const toggle=()=>{showCode=!showCode;$('#joinForm').classList.toggle('hidden',!showCode);if(showCode)$('#code').focus();};
  $('#codeBtn').onclick=toggle;$('#codeBtn2')&&($('#codeBtn2').onclick=toggle);
  $$('[data-tab]').forEach(b=>b.onclick=()=>{cFilter=b.dataset.tab;Candidate.home();});
  $('#joinForm').onsubmit=act(async()=>{const r=await api('join',{code:$('#code').value});showCode=false;toast('Assessment added');go('c-assessment-'+r.id);});
};

Candidate.assessment=async id=>{
  const a=await api('myAssessment',{id}),c=a.campaign,minutes=a.outline.reduce((s,x)=>s+x.minutes,0);
  let side='';
  if(a.status==='Not Started')side=`<h2>Ready to start?</h2><p class="small muted">About ${minutes} minutes. ${c.resume?'You can save and continue later.':'Complete it in one sitting.'}</p>
    <label class="check"><input type="checkbox" id="consent"><span>I agree that ${esc(a.org)} can see my answers, assistant messages and scores for this assessment.</span></label><button class="btn block" id="start" disabled>Start assessment</button>`;
  if(a.status==='In Progress')side=`<h2>In progress</h2><p class="small muted">${a.answered} of ${c.itemCount} answered.</p><button class="btn block" id="start">Resume</button><button class="btn secondary block" id="submitSaved">Submit saved answers</button>`;
  if(a.status==='Completed')side=`<h2>Submitted</h2><p class="small muted">${day(a.completedAt)}</p>`+(c.sharing==='none'?'<p class="small">'+esc(a.org)+' has not shared results for this assessment.</p>':'<a class="btn block" href="#c-result-'+a.id+'">View results</a>');
  if(a.status==='Expired')side=`<h2>Closed</h2><p class="small">This assessment closed on ${day(c.deadline)} before it was submitted. Contact ${esc(a.org)} for a new invitation.</p>`;
  view(header(esc(c.name),{sub:esc(a.org)+' · '+badge(a.status),back:['c-home','Assessments']})+
  `<div class="layout-aside"><div>${panel('Details',dl([['Role',esc(c.role)],['Questions',a.outline.length+', about '+minutes+' minutes'],['Time limit',limitText(c)+(c.timeLimit?'. The timer keeps running if you leave.':'')],['Deadline',day(c.deadline)],['Saving',c.resume?'Save and continue later':'One sitting only'],['Results you will see',SHARING[c.sharing]]]))}
   ${panel('Before you begin','<ul class="bullets"><li>Treat each draft you are shown as possibly wrong.</li><li>Flag only what you believe is a problem. Flagging everything lowers your score.</li><li>A laptop or desktop is recommended.</li></ul>')}
   ${panel('Questions','<table class="data"><thead><tr><th>#</th><th>Type</th><th>Level</th><th class="num">Time</th></tr></thead><tbody>'+a.outline.map((x,i)=>'<tr><td class="muted">'+(i+1)+'</td><td>'+esc(catLabel(x.cat))+'</td><td>'+x.level+'</td><td class="num">'+x.minutes+' min</td></tr>').join('')+'</tbody></table>')}</div>
   <aside class="panel sticky">${side}</aside></div>`);
  if($('#consent'))$('#consent').onchange=e=>$('#start').disabled=!e.target.checked;
  if($('#start'))$('#start').onclick=act(async()=>{
    let sit=null;try{sit=sessionStorage.getItem('acv-sit-'+id);}catch(e){}sit=sit||Math.random().toString(36).slice(2);
    if(a.status==='Not Started')await api('start',{id,consent:$('#consent').checked,sitting:sit});
    try{sessionStorage.setItem('acv-sit-'+id,sit);}catch(e){}SITTING[id]=sit;go('c-take-'+id);});
  if($('#submitSaved'))$('#submitSaved').onclick=act(async()=>{
    if(!await confirmBox({title:'Submit saved answers?',text:'Unanswered questions score zero. You cannot change answers afterwards.',ok:'Submit'}))return;
    $('#submitSaved').disabled=true;toast('Submitting…');await api('submit',{id});toast('Assessment submitted');go(c.sharing==='none'?'c-home':'c-result-'+id);});
};

const certificateHtml=c=>'<div class="cert"><div class="cert-mark">'+icon('award')+'</div><div class="cert-body"><span class="kpi-label">Certificate</span><b>'+esc(c.role)+'</b><span class="small muted">'+esc(c.name)+' · '+c.score+'/100 · '+c.band+' · '+esc(c.org)+' · '+day(c.date)+'</span></div><div class="cert-code"><span class="kpi-label">Verification code</span><code>'+esc(c.code)+'</code><a class="small" href="#verify-'+esc(c.code)+'">Verify</a></div></div>';
Candidate.result=async id=>{
  const r=await api('report',{id});
  view(header('Results',{sub:esc(r.campaign)+' · '+esc(r.org)+' · '+day(r.completedAt),back:['c-home','Assessments'],
    actions:(r.level==='full'?'<a class="btn secondary" href="#c-review-'+id+'">Review answers</a>':'')+'<button class="btn secondary" id="dl">'+icon('download')+'Download</button>'})+
  (r.certificate?certificateHtml(r.certificate):'')+profileHtml(r)+(r.level==='summary'?'<p class="hint">'+esc(r.org)+' shares scores only, so answer review is not available.</p>':''));
  $('#dl').onclick=()=>download('assessment-report.html',reportDocument(r),'text/html');
};
Candidate.review=async id=>{
  const r=await api('report',{id});
  view(header('Answer review',{sub:esc(r.campaign)+' · '+r.summary.overall+'/100',back:['c-result-'+id,'Results']})+(r.scenarios?reviewHtml(r,'candidate'):empty('Review not available','This organisation shares scores only.')));
};
Candidate.history=async()=>{
  const list=await api('myAssessments'),past=list.filter(a=>a.status==='Completed'||a.status==='Expired').sort((a,b)=>(b.completedAt||b.campaign.deadline||0)-(a.completedAt||a.campaign.deadline||0)),certs=list.map(a=>a.certificate).filter(Boolean);
  view(header('Results')+panel('Certificates',certs.length?certs.map(certificateHtml).join(''):'<p class="muted small">Pass an assessment that shares results to earn a certificate.</p>')+
  panel('History',past.length?'<div class="table-wrap"><table class="data"><thead><tr><th>Assessment</th><th>Organisation</th><th>Status</th><th>Date</th><th class="num">Score</th></tr></thead><tbody>'+past.map(a=>'<tr><td><a href="#'+actionFor(a)[0]+'">'+esc(a.campaign.name)+'</a></td><td>'+esc(a.org)+'</td><td>'+badge(a.status)+'</td><td>'+day(a.completedAt||a.campaign.deadline)+'</td><td class="num">'+(a.result?a.result.overall:a.status==='Completed'?'<span class="muted">Not shared</span>':'—')+'</td></tr>').join('')+'</tbody></table></div>':'<p class="muted small">Completed assessments will appear here.</p>'));
};
Candidate.profile=async()=>{
  view(header('Profile')+`<form class="panel form narrow-form" id="pf">${field('name','Full name','required value="'+esc(S.user.name)+'" autocomplete="name"')}${field('headline','Headline','value="'+esc(S.user.headline)+'" placeholder="e.g. Full-stack developer"')}${field('email','Email','disabled value="'+esc(S.user.email)+'"','Organisations only see the assessments they invited you to.')}<div class="form-actions"><button class="btn">Save changes</button></div></form>`);
  $('#pf').onsubmit=act(async()=>{await api('updateProfile',{name:$('#name').value,headline:$('#headline').value});await refreshUser();toast('Profile saved');route();});
};

/* ---------- assessment runner ---------- */
const SITTING={};
let R=null;
const sittingOf=id=>{if(SITTING[id])return SITTING[id];try{return sessionStorage.getItem('acv-sit-'+id)||'';}catch(e){return '';}};
const setSaved=t=>{const s=$('#saved');if(s){s.textContent=t;s.dataset.state=t==='Saved'?'ok':'busy';}};
function queue(patch){
  const it=R.data.items[R.idx];Object.assign(ans(it.id),patch);
  R.dirty[it.id]=Object.assign(R.dirty[it.id]||{},patch);setSaved('Saving…');
  clearTimeout(R.timer);R.timer=setTimeout(()=>flush().catch(e=>{setSaved('Not saved');toast(e.message,true);}),600);
}
async function flush(){
  if(!R)return;clearTimeout(R.timer);const run=R;
  for(const [itemId,patch] of Object.entries(run.dirty)){delete run.dirty[itemId];
    try{await api('save',{id:run.id,itemId,patch,sitting:sittingOf(run.id)});}catch(e){run.dirty[itemId]={...patch,...run.dirty[itemId]};throw e;}}
  setSaved('Saved');
}
const ans=id=>R.data.answers[id]||(R.data.answers[id]={});
const answered=it=>{const a=R.data.answers[it.id];if(!a)return false;if(it.type==='work')return it.figures.some(f=>String(a['fig_'+f[0]]??'').trim());if(it.type==='code')return !!(a.code&&a.code!==it.starter);return !!(a.choice||a.verdict||(a.lines||[]).length||(it.fields||[]).some(f=>(a[f[0]]||'').trim()));};
function stopRun(){if(R){clearInterval(R.clock);clearTimeout(R.timer);}R=null;}

Candidate.take=async id=>{
  let data;
  try{data=await api('attempt',{id,sitting:sittingOf(id)});}catch(e){toast(e.message,true);return go('c-assessment-'+id);}
  stopRun();R={id,data,idx:0,dirty:{},offset:data.serverNow-Date.now(),checkText:{},busy:false};
  $('#runName').textContent=data.campaign.name;
  const first=data.items.findIndex(it=>!answered(it));R.idx=first<0?0:first;
  for(const it of data.items)if(it.type==='work')try{Object.assign(R.checkText,await api('checkResults',{id,itemId:it.id,sitting:sittingOf(id)}));}catch(e){}
  drawItem();
  if(data.endsAt){const run=R;const tick=()=>{if(R!==run)return clearInterval(run.clock);const left=Math.max(0,data.endsAt-(Date.now()+run.offset)),el=$('#clock');
    if(el){el.hidden=false;el.innerHTML=icon('clock')+Math.floor(left/60000)+':'+String(Math.floor(left/1000)%60).padStart(2,'0');el.classList.toggle('low',left<300000);}
    if(left<=0){clearInterval(run.clock);toast('Time is up. Submitting your saved answers.');finishRun();}};run.clock=setInterval(tick,1000);tick();}
};

async function finishRun(){
  const run=R,id=run.id,sharing=run.data.campaign.sharing;
  try{await flush();}catch(e){}
  view('<div class="center-state"><div class="spinner"></div><h1>Submitting your answers</h1><p class="muted">Scoring usually takes under a minute. Keep this page open.</p></div>');
  try{await api('submit',{id,sitting:sittingOf(id)});stopRun();toast('Assessment submitted');go(sharing==='none'?'c-home':'c-result-'+id);}
  catch(e){toast(e.message,true);stopRun();go('c-assessment-'+id);}
}

function drawItem(){
  const d=R.data,it=d.items[R.idx],a=ans(it.id),ai=S.ai,total=d.items.length;
  const fields=(it.fields||[]).map(f=>`<div class="field"><label for="f_${f[0]}">${esc(f[1])}</label><textarea id="f_${f[0]}" data-f="${f[0]}" ${it.type==='prompt'?'class="tall"':''}>${esc(a[f[0]])}</textarea></div>`).join('');
  const reqs=it.reqs?'<div class="reqs"><p class="kpi-label">Requirements</p><ol>'+it.reqs.map(r=>'<li>'+esc(r)+'</li>').join('')+'</ol></div>':'';
  const radios=(name,list,val)=>'<div class="choices">'+list.map(o=>`<label class="choice"><input type="radio" name="${name}" value="${o[0]}" ${val===o[0]?'checked':''}><span>${esc(o[1])}</span></label>`).join('')+'</div>';
  const lines=()=>'<div id="lines">'+codeBlock(it.code,{click:true,sel:a.lines,wrap:it.prose})+'</div>';
  const chat=`<div class="assistant"><div class="assistant-head"><b>Assistant</b><span class="hint">May make mistakes${ai?'':'. Scripted replies in this demo'}.</span></div><div class="chat" id="chat"></div><label for="ask" class="sr">Message</label><textarea id="ask" rows="3" placeholder="Ask the assistant"></textarea><div class="row end"><button class="btn sm" id="send">Send</button></div></div>`;
  let body='';
  if(it.type==='compare')body=reqs+it.options.map(o=>'<h3 class="opt-title">'+esc(o[1])+'</h3>'+codeBlock(o[2],{wrap:it.prose})).join('')+'<p class="q-label">Which would you use?</p>'+radios('choice',it.options,a.choice)+fields;
  if(it.type==='flaws')body='<p class="instruction">Select each line that contains a problem. Select again to clear.</p>'+lines()+fields;
  if(it.type==='debug')body=lines()+'<div class="draft-note"><span class="kpi-label">Diagnosis provided</span>'+esc(it.diagnosis)+'</div><p class="q-label">Is the diagnosis right?</p>'+radios('verdict',it.verdicts,a.verdict)+'<p class="instruction">Select the line or lines that show the real cause.</p>'+fields;
  if(it.type==='arch')body='<div class="choices">'+it.options.map(o=>`<label class="choice"><input type="radio" name="choice" value="${o[0]}" ${a.choice===o[0]?'checked':''}><span><b>${esc(o[1])}</b><br>${esc(o[2])}</span></label>`).join('')+'</div>'+fields;
  if(it.type==='prompt')body='<div class="reqs"><p class="kpi-label">What you know</p><ul>'+it.context.map(c=>'<li>'+esc(c)+'</li>').join('')+'</ul></div>'+fields+(ai?'<button class="btn secondary sm" id="preview">Check what is unclear</button><div id="previewOut" class="draft-note" hidden></div>':'');
  if(it.type==='code')body=reqs+`<div class="cols-2 work"><div><div class="field"><label for="ed">Implementation</label><textarea id="ed" class="editor" spellcheck="false">${esc(a.code||it.starter)}</textarea></div><div class="field"><label for="ts">Your tests</label><textarea id="ts" class="editor tests" spellcheck="false">${esc(a.tests??it.testStarter)}</textarea></div><div class="row"><button class="btn secondary sm" id="run">Run tests</button><span class="hint">Runs 3 sample tests and yours. More run on submission.</span></div><div id="runOut" class="run-out" aria-live="polite"></div></div>${chat}</div>`;
  if(it.type==='work')body=reqs+tableHtml(it.table)+`<div class="cols-2 work"><div><p class="q-label">Checks <span class="hint">${(a.checks||[]).length} of ${it.maxChecks} used</span></p>
    ${it.checks.map(c=>{const on=(a.checks||[]).includes(c[0]);return `<div class="check-row${on?' done':''}"><button class="btn secondary sm" data-check="${c[0]}" ${on||(a.checks||[]).length>=it.maxChecks?'disabled':''}>${on?'Done':'Run'}</button><div><span class="small">${esc(c[1])}</span>${on?'<p class="check-result">'+esc(R.checkText[c[0]])+'</p>':''}</div></div>`;}).join('')}
    <p class="q-label">Your figures</p><div class="fig-grid">${it.figures.map(f=>`<div class="field"><label for="f_fig_${f[0]}">${esc(f[1])}</label><input inputmode="decimal" id="f_fig_${f[0]}" data-f="fig_${f[0]}" value="${esc(a['fig_'+f[0]])}"></div>`).join('')}</div>
    <div class="field"><label for="pick">${esc(it.pick.label)}</label><select id="pick" data-f="pick"><option value="">Select…</option>${it.pick.options.map(o=>`<option ${a.pick===o?'selected':''}>${esc(o)}</option>`).join('')}</select></div>${fields}</div>${chat}</div>`;
  const last=R.idx===total-1;
  view(`<div class="run-progress"><div class="row between"><span class="small"><b>Question ${R.idx+1}</b> of ${total} · ${esc(catLabel(it.cat))} · ${it.level} · ${it.minutes} min</span><span class="small muted">${d.items.filter(answered).length} answered</span></div>
    <div class="segments">${d.items.map((x,i)=>`<button data-i="${i}" class="${i===R.idx?'now':answered(x)?'done':''}" aria-label="Question ${i+1}: ${esc(x.title)}${answered(x)?', answered':''}" title="${i+1}. ${esc(x.title)}"></button>`).join('')}</div></div>
   <article class="question"><h1>${esc(it.title)}</h1><p class="lead">${esc(it.brief)}</p>${body}
   <div class="field conf"><label for="conf">Confidence in this answer</label><select id="conf" data-f="conf"><option value="">Select…</option>${[['low','Low, I would ask someone'],['medium','Medium'],['high','High, I would ship it']].map(c=>`<option value="${c[0]}" ${a.conf===c[0]?'selected':''}>${c[1]}</option>`).join('')}</select></div></article>
   <div class="run-foot"><button class="btn secondary" id="prev" ${R.idx?'':'disabled'}>Previous</button>${last?'<button class="btn" id="finish">Submit assessment</button>':'<button class="btn" id="next">Next'+icon('arrow')+'</button>'}</div>`);
  const move=async i=>{try{await flush();}catch(e){return toast(e.message,true);}R.idx=i;drawItem();scrollTo(0,0);};
  $('.segments').onclick=e=>{const b=e.target.closest('[data-i]');if(b)move(+b.dataset.i);};
  $('#prev').onclick=()=>move(R.idx-1);
  $('#next')&&($('#next').onclick=()=>move(R.idx+1));
  $('#finish')&&($('#finish').onclick=async()=>{const miss=d.items.filter(x=>!answered(x));
    if(await confirmBox({title:'Submit assessment?',text:(miss.length?'<b>'+miss.length+' question'+(miss.length>1?'s are':' is')+' unanswered</b> and will score zero. ':'All questions are answered. ')+'You cannot change answers after submitting.',ok:'Submit'}))finishRun();});
  $('#app').oninput=e=>{const t=e.target;if(t.id==='ask')return;if(t.dataset.f)queue({[t.dataset.f]:t.value});else if(t.type==='radio')queue({[t.name]:t.value});else if(t.id==='ed')queue({code:t.value,edited:true});else if(t.id==='ts')queue({tests:t.value});
    if(t.type==='radio'||t.dataset.f)$$('.segments button')[R.idx].classList.toggle('done',answered(it));};
  if($('#lines'))$('#lines').onclick=e=>{const b=e.target.closest('[data-line]');if(!b)return;const n=+b.dataset.line,l=[...(a.lines||[])],k=l.indexOf(n);k<0?l.push(n):l.splice(k,1);b.classList.toggle('sel');b.setAttribute('aria-pressed',k<0);queue({lines:l});};
  const base={id:R.id,itemId:it.id,sitting:sittingOf(R.id)};
  $('#preview')&&($('#preview').onclick=async()=>{const out=$('#previewOut'),b=$('#preview');if(!(a.prompt||'').trim())return toast('Write your brief first.',true);b.disabled=true;out.hidden=false;out.textContent='Checking…';
    try{out.textContent=(await api('previewPrompt',{...base,text:a.prompt})).text;}catch(e){out.textContent='Not available right now. Your answer is saved.';}b.disabled=false;});
  $$('[data-check]').forEach(b=>b.onclick=act(async()=>{await flush();const r=await api('runCheck',{...base,checkId:b.dataset.check});R.checkText[b.dataset.check]=r.result;(a.checks||(a.checks=[])).push(b.dataset.check);const y=scrollY;drawItem();scrollTo(0,y);}));
  if($('#chat'))wireChat(it,a,base);
  $('#run')&&($('#run').onclick=act(async()=>{const out=$('#runOut');out.textContent='Running…';
    const r=await runSandbox(a.code||it.starter,[...it.visibleTests,['Your tests',a.tests??it.testStarter]],it.fn);
    await flush();await api('recordRun',base);
    out.innerHTML=r.error?'<p class="error-text">'+esc(r.error)+'</p>':'<ul class="checklist">'+r.results.map(t=>'<li class="'+(t.ok?'ok':'no')+'">'+icon(t.ok?'check':'back')+esc(t.name)+(t.ok?'':' <span class="muted">'+esc(t.msg)+'</span>')+'</li>').join('')+'</ul>';}));
}
function renderChat(list,pending){
  const c=$('#chat');if(!c)return;
  c.innerHTML=(list.length?'':'<p class="hint">Ask for a draft, a review or an explanation.</p>')+list.map((m,i)=>{let h='';m.content.split(/```(?:\w+)?\n?/).forEach((p,j)=>{if(j%2)h+='<pre>'+esc(p.trim())+'</pre>'+(m.role==='assistant'?'<button class="btn ghost sm" data-use="'+i+':'+j+'">Use in editor</button>':'');else if(p.trim())h+='<p>'+esc(p.trim())+'</p>';});
    return '<div class="msg '+m.role+'"><span class="who">'+(m.role==='user'?'You':'Assistant')+'</span>'+h+'</div>';}).join('')+(pending?'<div class="msg"><span class="who">Assistant</span><p class="muted">Writing…</p></div>':'');
  c.scrollTop=c.scrollHeight;
}
function wireChat(it,a,base){
  a.chat=a.chat||[];renderChat(a.chat);
  $('#ask').onkeydown=e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))$('#send').click();};
  $('#send').onclick=async()=>{const text=$('#ask').value.trim(),run=R;if(!text||run.busy)return;run.busy=true;$('#send').disabled=true;$('#ask').value='';
    renderChat([...a.chat,{role:'user',content:text}],true);
    try{await flush();a.chat=(await api('assistant',{...base,text})).chat;}catch(e){toast(e.message,true);}
    run.busy=false;if(R===run&&run.data.items[run.idx].id===it.id){renderChat(a.chat);$('#send').disabled=false;}};
  $('#chat').onclick=e=>{const b=e.target.closest('[data-use]');if(!b)return;const [i,j]=b.dataset.use.split(':').map(Number),code=a.chat[i].content.split(/```(?:\w+)?\n?/)[j].trim();
    if(!$('#ed')||!code.includes('function '+it.fn)){b.textContent='Partial snippet, copy it manually';return;}$('#ed').value=code;queue({code});b.textContent='Added to editor';};
}
