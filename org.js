/* Organization portal. */
const Org={};
const can=p=>S.user.perms.includes(p);
const inviteLink=code=>S.server?location.origin+location.pathname+'#join-'+code:null;
const compAverages=(rows,roleKey)=>S.catalog.competencies[roleKey].map((c,i)=>({...c,score:mean(rows.map(r=>r.comp?.[i]).filter(v=>v!==null&&v!==undefined))}));
const newBtn=()=>can('campaign')?'<a class="btn" href="#o-new">'+icon('plus')+'New campaign</a>':'';
const isClosed=c=>c.status==='closed'||(c.deadline&&c.deadline<Date.now());
const tableOf=(heads,rows)=>'<div class="table-wrap"><table class="data"><thead><tr>'+heads.map(h=>'<th'+(h[1]?' class="'+h[1]+'"':'')+'>'+h[0]+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';

Org.home=async()=>{
  const {campaigns,rows,activity}=await api('overview'),done=rows.filter(r=>r.status==='Completed');
  if(!campaigns.length)return view(header('Overview',{sub:esc(S.user.org.name)})+empty('No campaigns yet','Create a campaign, then invite candidates by email or link.',newBtn()));
  const active=campaigns.filter(c=>!isClosed(c)),review=done.filter(r=>!r.decision).sort((a,b)=>b.completedAt-a.completedAt);
  view(header('Overview',{sub:esc(S.user.org.name),actions:newBtn()})+
  kpis([[active.length,'Active campaigns'],[pct(done.length,rows.length)+'%','Completion rate'],[review.length,'Awaiting review'],[mean(done.map(r=>r.score))??'—','Average score']])+
  panel('Campaigns',tableOf([['Campaign'],['Role'],['Deadline'],['Completion','w-meter'],['Avg','num']],campaigns.map(c=>'<tr><td><a href="#o-campaign-'+c.id+'">'+esc(c.name)+'</a></td><td>'+esc(c.role)+'</td><td>'+(isClosed(c)?badge('Closed'):day(c.deadline))+'</td><td><div class="meter-row">'+meter(pct(c.completed,c.invited),'completion')+'<span class="small muted">'+c.completed+'/'+c.invited+'</span></div></td>'+scoreCell(c.average)+'</tr>')),{actions:'<a class="small" href="#o-campaigns">View all</a>'})+
  '<div class="cols-2">'+panel('Awaiting review',review.length?'<ul class="rows">'+review.slice(0,6).map(r=>'<li><a href="#o-report-'+r.id+'">'+esc(r.name)+'</a><span class="muted small">'+esc(r.campaign)+'</span><span class="score-pill '+heat(r.score)+'">'+r.score+'</span></li>').join('')+'</ul>'+(review.length>6?'<a class="small" href="#o-candidates" id="seeReview">View all '+review.length+'</a>':''):'<p class="muted small">Every completed assessment has a decision.</p>')+
  panel('Recent activity',activity.length?'<ul class="rows">'+activity.slice(0,8).map(a=>'<li><a href="#o-'+(/completed/.test(a.text)?'report-'+a.id:'candidates')+'">'+esc(a.text)+'</a><span class="muted small nowrap">'+ago(a.at)+'</span></li>').join('')+'</ul>':'<p class="muted small">No activity yet.</p>')+'</div>');
  $('#seeReview')&&($('#seeReview').onclick=()=>{F={...F0,status:'Completed',decision:'__none'};});
};

Org.campaigns=async()=>{
  const {campaigns}=await api('overview');
  view(header('Campaigns',{actions:newBtn()})+(campaigns.length?panel('',tableOf([['Campaign'],['Status'],['Deadline'],['Invited','num'],['Completed','num'],['In progress','num'],['Avg','num']],
    campaigns.map(c=>'<tr><td><a href="#o-campaign-'+c.id+'">'+esc(c.name)+'</a><div class="small muted">'+esc(c.role)+' · '+c.itemCount+' questions</div></td><td>'+badge(isClosed(c)?'Closed':'Open')+'</td><td>'+day(c.deadline)+'</td><td class="num">'+c.invited+'</td><td class="num">'+c.completed+'</td><td class="num">'+c.inProgress+'</td>'+scoreCell(c.average)+'</tr>')),{cls:'flush'})
    :empty('No campaigns yet','Create a campaign to start inviting candidates.',newBtn())));
};

Org.new=async()=>{
  if(!can('campaign'))return view(empty('Not available','Only owners and administrators can create campaigns.'));
  const soon=new Date(Date.now()+14*86400000).toISOString().slice(0,10);
  view(header('New campaign',{back:['o-campaigns','Campaigns']})+`<form id="nc" class="form">
  <section class="form-section"><div class="form-intro"><h2>Assessment</h2><p class="hint">Questions are selected from the competencies and levels you choose. Adjust the list if needed.</p></div><div>
   ${field('name','Campaign name','required placeholder="e.g. Q1 developer hiring"')}${sel('role','Role',S.catalog.roles.map(r=>[r.key,r.name]),'fullstack')}
   <fieldset><legend>Competencies</legend><div class="checks" id="comps"></div></fieldset>
   <fieldset><legend>Levels</legend><div class="checks" id="levels">${['Foundation','Intermediate','Advanced'].map(l=>`<label><input type="checkbox" value="${l}" checked>${l}</label>`).join('')}</div></fieldset>
   <fieldset><legend>Questions</legend><div id="items" class="item-list"></div><p class="hint" id="coverage" aria-live="polite"></p></fieldset></div></section>
  <section class="form-section"><div class="form-intro"><h2>Settings</h2><p class="hint">You can change the deadline and results sharing later.</p></div><div class="form-grid">
   ${field('deadline','Deadline','type="date" required value="'+soon+'"')}${field('limit','Time limit (minutes)','type="number" min="0" max="480" value="0"','0 means no limit')}
   ${field('pass','Pass mark','type="number" min="40" max="95" value="70"')}${sel('resume','Saving',[['1','Candidates can save and continue'],['0','One sitting only']],'1')}
   ${sel('sharing','Results shared with candidates',[['summary','Score and competencies'],['full','Score, competencies and answers'],['none','None']],'summary')}</div></section>
  <div class="form-foot"><a class="btn secondary" href="#o-campaigns">Cancel</a><button class="btn">Create campaign</button></div></form>`);
  const picked=s=>$$(s+' input:checked').map(i=>i.value);
  const role=()=>$('#role').value,list=()=>S.catalog.roles.find(r=>r.key===role()).items,comps=()=>S.catalog.competencies[role()];
  const coverage=()=>{const ids=picked('#items'),its=list().filter(i=>ids.includes(i.id)),got=new Set(its.flatMap(i=>i.covers)),miss=picked('#comps').filter(c=>!got.has(c));
    $('#coverage').innerHTML='<b>'+its.length+' questions</b>, about '+its.reduce((s,i)=>s+i.minutes,0)+' minutes.'+(miss.length?' <span class="warn-text">Not covered: '+miss.map(m=>esc(comps().find(c=>c.id===m).name)).join(', ')+'.</span>':'');};
  const suggest=()=>{const cs=picked('#comps'),levels=picked('#levels');
    $('#items').innerHTML=list().map(i=>{const on=levels.includes(i.level)&&i.covers.some(c=>cs.includes(c));return `<label class="item"><input type="checkbox" value="${i.id}" ${on?'checked':''}><span class="item-title">${esc(i.title)}</span><span class="small muted">${esc(catLabel(i.cat))}</span><span class="small muted">${i.level}</span><span class="small muted num">${i.minutes} min</span></label>`;}).join('');coverage();};
  const drawComps=()=>{const prev=$$('#comps input').length?picked('#comps'):null;$('#comps').innerHTML=comps().map(c=>`<label><input type="checkbox" value="${c.id}" ${!prev||prev.includes(c.id)?'checked':''}>${esc(c.name)}</label>`).join('');};
  drawComps();suggest();
  $('#role').onchange=()=>{drawComps();suggest();};$('#comps').onchange=suggest;$('#levels').onchange=suggest;$('#items').onchange=coverage;
  $('#nc').onsubmit=act(async()=>{if(!picked('#items').length)return toast('Select at least one question.',true);
    const r=await api('saveCampaign',{name:$('#name').value,roleKey:role(),itemIds:picked('#items'),competencies:picked('#comps'),deadline:new Date($('#deadline').value+'T23:59:00').getTime(),timeLimit:+$('#limit').value,passMark:+$('#pass').value,resume:$('#resume').value==='1',sharing:$('#sharing').value});
    toast('Campaign created');go('o-campaign-'+r.id);});
};

Org.campaign=async id=>{
  const {campaign:c,outline,rows}=await api('campaign',{id}),done=rows.filter(r=>r.status==='Completed'),closed=c.status==='closed',past=c.deadline&&c.deadline<Date.now();
  const count=s=>rows.filter(r=>r.status===s).length,mgr=can('campaign');
  const text=(email,code)=>'You are invited to the "'+c.name+'" assessment from '+S.user.org.name+'. '+(S.server?'Open '+inviteLink(code):'Invitation code: '+code)+' and sign in as '+email+'. Deadline: '+day(c.deadline)+'.';
  view(header(esc(c.name),{sub:esc(c.role)+' · '+outline.length+' questions · Pass mark '+c.passMark+' · '+badge(closed||past?'Closed':'Open'),back:['o-campaigns','Campaigns'],
    actions:mgr?'<button class="btn secondary" id="toggle">'+(closed?'Reopen':'Close campaign')+'</button>'+(closed||past?'':'<button class="btn" id="invBtn">'+icon('mail')+'Invite</button>'):''})+
  kpis([[rows.length,'Invited'],[count('Not Started'),'Not started'],[count('In Progress'),'In progress'],[count('Completed'),'Completed'],[count('Expired'),'Expired']])+
  `<div class="layout-aside"><div>${panel('Candidates',rows.length?tableOf([['Candidate'],['Status'],['Score','num'],['Decision'],['','right']],rows.map(r=>'<tr><td>'+esc(r.name)+'<div class="small muted">'+esc(r.email)+'</div></td><td>'+badge(r.status)+'</td>'+scoreCell(r.score)+'<td>'+decisionBadge(r.decision)+'</td><td class="right nowrap">'+(r.status==='Completed'?'<a class="btn ghost sm" href="#o-report-'+r.id+'">Report</a>':r.code?'<button class="btn ghost sm" data-copy="'+r.code+'" data-email="'+esc(r.email)+'" title="Copy invitation message">'+icon('copy')+'Copy invite</button>'+(r.status==='Not Started'?'<button class="btn ghost sm danger-text" data-withdraw="'+r.id+'" data-name="'+esc(r.name||r.email)+'">Withdraw</button>':''):'')+'</td></tr>')):empty('No candidates yet',mgr?'Invite candidates by email or share the campaign code.':'',''),{cls:'flush'})}
   ${panel('Competency averages',done.length?compRows(compAverages(done,c.roleKey)):'<p class="muted small">Shown after the first completed assessment.</p>')}</div>
   <aside>${mgr?`<form class="panel" id="inv"><h2>Invite candidates</h2><div class="field"><label for="emails">Email addresses</label><textarea id="emails" rows="4" placeholder="jane@example.com&#10;Sam Lee &lt;sam@example.com&gt;"></textarea><p class="hint">One per line or separated by commas.</p></div><button class="btn block" ${closed||past?'disabled':''}>Create invitations</button><div id="invOut"></div></form>
    ${panel('Shareable code','<p class="small muted">Anyone with this code can join from their candidate account.</p><div class="copy-field"><code>'+esc(c.linkCode)+'</code><button class="btn secondary sm" id="copyLink">'+icon('copy')+'Copy '+(S.server?'link':'code')+'</button></div>')}
    <form class="panel" id="setForm"><h2>Settings</h2>${field('dl','Deadline','type="date" value="'+(c.deadline?new Date(c.deadline).toISOString().slice(0,10):'')+'"')}${sel('sh','Results shared with candidates',[['summary','Score and competencies'],['full','Score, competencies and answers'],['none','None']],c.sharing)}<button class="btn secondary block">Save settings</button></form>`:''}
    ${panel('Questions','<ol class="q-list">'+outline.map(x=>'<li><span>'+esc(x.title)+'</span><span class="small muted">'+esc(catLabel(x.cat))+' · '+x.level+'</span></li>').join('')+'</ol>')}</aside></div>`);
  if(!mgr)return;
  $('#invBtn')&&($('#invBtn').onclick=()=>{$('#emails').focus();$('#inv').scrollIntoView({block:'center'});});
  $('#toggle').onclick=act(async()=>{if(!closed&&!await confirmBox({title:'Close this campaign?',text:'Candidates who have not submitted will no longer be able to. You can reopen it later.',ok:'Close campaign',danger:true}))return;
    await api('saveCampaign',{id,status:closed?'open':'closed'});toast(closed?'Campaign reopened':'Campaign closed');Org.campaign(id);});
  $('#copyLink').onclick=()=>copyText(S.server?inviteLink(c.linkCode):c.linkCode);
  $('#setForm').onsubmit=act(async()=>{await api('saveCampaign',{id,sharing:$('#sh').value,deadline:$('#dl').value?new Date($('#dl').value+'T23:59:00').getTime():null});toast('Settings saved');Org.campaign(id);});
  $$('[data-copy]').forEach(b=>b.onclick=()=>copyText(text(b.dataset.email,b.dataset.copy)));
  $$('[data-withdraw]').forEach(b=>b.onclick=act(async()=>{if(!await confirmBox({title:'Withdraw invitation?',text:esc(b.dataset.name)+' will no longer be able to take this assessment.',ok:'Withdraw',danger:true}))return;await api('withdraw',{id:b.dataset.withdraw});toast('Invitation withdrawn');Org.campaign(id);}));
  $('#inv').onsubmit=act(async()=>{const r=await api('invite',{campaignId:id,emails:$('#emails').value});await Org.campaign(id);
    $('#invOut').innerHTML='<div class="result-box">'+(r.added.length?'<p><b>'+r.added.length+' invitation'+(r.added.length>1?'s':'')+' created.</b> Emails are not sent automatically.</p><ul class="rows">'+r.added.map(x=>'<li><span>'+esc(x.email)+'</span><code>'+x.code+'</code><a class="small" href="mailto:'+esc(encodeURIComponent(x.email))+'?subject='+encodeURIComponent('Assessment invitation')+'&body='+encodeURIComponent(text(x.email,x.code))+'">Email</a></li>').join('')+'</ul>':'')+(r.skipped.length?'<p class="small warn-text">Skipped: '+r.skipped.map(esc).join(', ')+'</p>':'')+'</div>';
    if(r.added.length)toast(r.added.length+' invitation'+(r.added.length>1?'s':'')+' created');});
};

const F0={q:'',campaign:'',status:'',role:'',min:'',decision:'',sort:'date'};
let F={...F0},picks=new Set();
Org.candidates=async()=>{
  const {rows,campaigns}=await api('overview');
  view(header('Candidates',{actions:can('export')?'<button class="btn secondary" id="export">'+icon('download')+'Export CSV</button>':''})+
  `<div class="filter-bar"><div class="search">${icon('search')}<label for="q" class="sr">Search</label><input id="q" placeholder="Search name or email" value="${esc(F.q)}"></div>
  ${sel('campaign','Campaign',[['','All campaigns'],...campaigns.map(c=>[c.id,c.name])],F.campaign)}${sel('status','Status',[['','All statuses'],...['Not Started','In Progress','Completed','Expired'].map(s=>[s,s])],F.status)}${sel('role','Role',[['','All roles'],...S.catalog.roles.map(r=>[r.key,r.name])],F.role)}${sel('min','Score',[['','Any score'],['50','50+'],['70','70+'],['85','85+']],F.min)}${sel('decision','Decision',[['','Any decision'],['__none','Not reviewed'],['advance','Advance'],['hold','Hold'],['decline','Decline']],F.decision)}${sel('sort','Sort',[['date','Most recent'],['score','Highest score'],['name','Name']],F.sort)}</div>
  <div id="results"></div><div class="compare-bar" id="cmpBar" hidden><span id="cmpText"></span><button class="btn ghost sm" id="cmpClear">Clear</button><button class="btn sm" id="cmp">${icon('compare')}Compare</button></div>`);
  let shown=[];
  const syncBar=()=>{const n=picks.size;$('#cmpBar').hidden=!n;$('#cmpText').textContent=n+' selected'+(n<2?' · select at least 2':n>=4?' · maximum 4':'');$('#cmp').disabled=n<2;};
  const draw=()=>{shown=rows.filter(r=>(!F.q||(r.name+' '+r.email).toLowerCase().includes(F.q.toLowerCase()))&&(!F.campaign||r.campaignId===F.campaign)&&(!F.status||r.status===F.status)&&(!F.role||r.roleKey===F.role)&&(!F.min||(r.score!==null&&r.score>=+F.min))&&(!F.decision||(F.decision==='__none'?r.status==='Completed'&&!r.decision:r.decision===F.decision)))
      .sort((a,b)=>F.sort==='score'?(b.score??-1)-(a.score??-1):F.sort==='date'?(b.completedAt||b.invitedAt)-(a.completedAt||a.invitedAt):a.name.localeCompare(b.name));
    const filtered=Object.keys(F0).some(k=>k!=='sort'&&F[k]);
    $('#results').innerHTML='<div class="row between result-count"><span class="small muted">'+shown.length+' of '+rows.length+' candidates</span>'+(filtered?'<button class="btn ghost sm" id="reset">Clear filters</button>':'')+'</div>'+(shown.length?panel('',tableOf([['<span class="sr">Select</span>','w-check'],['Candidate'],['Campaign'],['Status'],['Score','num'],['Decision']],shown.map(r=>'<tr><td>'+(r.status==='Completed'?'<input type="checkbox" class="pick" aria-label="Select '+esc(r.name)+' to compare" data-p="'+r.id+'" '+(picks.has(r.id)?'checked':'')+'>':'')+'</td><td>'+(r.status==='Completed'?'<a href="#o-report-'+r.id+'">'+esc(r.name)+'</a>':esc(r.name))+'<div class="small muted">'+esc(r.email)+'</div></td><td>'+esc(r.campaign)+'<div class="small muted">'+esc(r.role)+'</div></td><td>'+badge(r.status)+'</td>'+scoreCell(r.score)+'<td>'+decisionBadge(r.decision)+'</td></tr>')),{cls:'flush'}):empty(rows.length?'No matching candidates':'No candidates yet',rows.length?'Try removing a filter.':'Invite candidates from a campaign.'));
    $('#reset')&&($('#reset').onclick=()=>{F={...F0,sort:F.sort};Org.candidates();});
    $$('.pick').forEach(c=>c.onchange=()=>{if(c.checked&&picks.size>=4){c.checked=false;return toast('You can compare up to 4 candidates.',true);}c.checked?picks.add(c.dataset.p):picks.delete(c.dataset.p);syncBar();});syncBar();};
  for(const k of Object.keys(F0))$('#'+k).oninput=e=>{F[k]=e.target.value;draw();};
  $('#cmp').onclick=()=>go('o-compare-'+[...picks].join('-'));$('#cmpClear').onclick=()=>{picks.clear();draw();};
  draw();
  $('#export')&&($('#export').onclick=act(async()=>{await api('canExport');const comps=S.catalog.competencies.fullstack;
    download('candidates.csv',csv([['Name','Email','Campaign','Role','Status','Completed','Score','Passed','Decision',...comps.map(c=>c.id==='tech'?'Technical or domain judgment':c.name)],...shown.map(r=>[r.name,r.email,r.campaign,r.role,r.status,r.completedAt?new Date(r.completedAt).toISOString().slice(0,10):'',r.score,r.passed===null?'':r.passed?'Yes':'No',DECISION[r.decision]||'',...(r.comp||comps.map(()=>''))])]),'text/csv');toast('Exported '+shown.length+' rows');}));
};

Org.report=async id=>{
  const r=await api('report',{id});
  view(header(esc(r.name),{sub:esc(r.email)+' · '+esc(r.campaign)+' · Completed '+day(r.completedAt)+' in '+r.minutes+' min',back:['o-candidates','Candidates'],actions:can('export')?'<button class="btn secondary" id="dl">'+icon('download')+'Export</button>':''})+
  `<div class="layout-aside"><div>${profileHtml(r)}</div><aside><form class="panel" id="nf"><h2>Decision</h2>${sel('dec','Recommendation',[['','Not decided'],['advance','Advance'],['hold','Hold'],['decline','Decline']],r.decision)}<div class="field"><label for="note">Add a note</label><textarea id="note" rows="3" placeholder="Visible to your team only"></textarea></div><button class="btn block">Save</button>
   ${r.notes.length?'<div class="notes">'+r.notes.map(n=>'<div class="note"><span class="small"><b>'+esc(n.by)+'</b> <span class="muted">'+day(n.at)+'</span></span><p>'+esc(n.text)+'</p></div>').join('')+'</div>':''}</form>
   <div class="panel"><p class="small muted">Use the score as one input alongside interviews and references. The scoring has not yet been validated for hiring decisions.</p>${r.certificate?'<p class="small">Certificate <code>'+esc(r.certificate.code)+'</code></p>':''}</div></aside></div>
  <h2 class="section-title">Answers</h2>`+reviewHtml(r,'org'));
  $('#nf').onsubmit=act(async()=>{await api('addNote',{id,text:$('#note').value,decision:$('#dec').value});toast('Saved');Org.report(id);});
  $('#dl')&&($('#dl').onclick=act(async()=>{await api('canExport');download('report-'+r.name.replace(/[^\w]+/g,'-')+'.html',reportDocument(r),'text/html');}));
};

Org.compare=async arg=>{
  const ids=(arg||'').split('-').filter(Boolean).slice(0,4);
  if(ids.length<2)return view(header('Compare candidates',{back:['o-candidates','Candidates']})+empty('Select candidates to compare','Choose 2 to 4 completed candidates from the candidate list.','<a class="btn" href="#o-candidates">Go to candidates</a>'));
  const reps=[];for(const id of ids)reps.push(await api('report',{id}));
  const roles=new Set(reps.map(r=>r.role)),camps=new Set(reps.map(r=>r.campaignId));
  view(header('Compare candidates',{back:['o-candidates','Candidates']})+
  (roles.size>1||camps.size>1?'<div class="notice">These candidates took different '+(roles.size>1?'role assessments':'campaigns')+', so their questions differ.</div>':'')+
  '<div class="cols-2">'+panel('Competencies',tableOf([['Competency'],...reps.map((r,i)=>['<a href="#o-report-'+r.id+'"><i class="dot" style="background:'+SERIES[i]+'"></i>'+esc(r.name)+'</a>','num'])],
    ['<tr class="total"><td>Overall</td>'+reps.map(r=>scoreCell(r.summary.overall)).join('')+'</tr>',...reps[0].summary.comp.map((c,i)=>'<tr><td>'+esc(c.name)+'</td>'+reps.map(r=>scoreCell(r.summary.comp[i].score)).join('')+'</tr>')]),{cls:'flush'})+
  panel('Profile',radar(reps.map(r=>r.summary))+'<div class="legend-row">'+reps.map((r,i)=>'<span><i class="dot" style="background:'+SERIES[i]+'"></i>'+esc(r.name)+'</span>').join('')+'</div>')+'</div>');
};

let aRole='';
Org.analytics=async()=>{
  const {rows,campaigns}=await api('overview');
  const roles=S.catalog.roles.filter(r=>campaigns.some(c=>c.roleKey===r.key));
  if(!roles.length)return view(header('Analytics')+empty('No data yet','Analytics appear once candidates complete assessments.',newBtn()));
  if(!roles.some(r=>r.key===aRole))aRole=roles[0].key;
  const mine=rows.filter(r=>r.roleKey===aRole),done=mine.filter(r=>r.status==='Completed'),comps=compAverages(done,aRole),camps=campaigns.filter(c=>c.roleKey===aRole);
  const bands=[['Expert','85+',85,101],['Proficient','70–84',70,85],['Developing','50–69',50,70],['Emerging','Below 50',0,50]];
  const weakest=comps.filter(c=>c.score!==null).sort((a,b)=>a.score-b.score)[0];
  view(header('Analytics',{sub:'Results by role, so candidates are compared on the same questions.'})+
  '<div class="tabs" role="tablist">'+roles.map(r=>'<button role="tab" data-role="'+r.key+'" aria-selected="'+(r.key===aRole)+'">'+esc(r.name)+'</button>').join('')+'</div>'+
  (done.length?kpis([[done.length,'Completed'],[pct(done.length,mine.length)+'%','Completion rate'],[mean(done.map(r=>r.score)),'Average score'],[pct(done.filter(r=>r.passed).length,done.length)+'%','Met pass mark']])+
  '<div class="cols-2">'+panel('Score distribution','<table class="comp"><tbody>'+bands.map(([l,range,lo,hi])=>{const n=done.filter(r=>r.score>=lo&&r.score<hi).length;return '<tr><td>'+l+' <span class="muted small">'+range+'</span></td><td class="bar-cell">'+meter(pct(n,done.length),l)+'</td><td class="num">'+n+'</td></tr>';}).join('')+'</tbody></table>')+
  panel('Competency averages',compRows(comps)+(weakest?'<p class="hint">Lowest average: <b>'+esc(weakest.name)+'</b>.</p>':''))+'</div>'+
  panel('By campaign',tableOf([['Campaign'],['Completed','num'],...S.catalog.competencies[aRole].map(c=>['<span title="'+esc(c.name)+'">'+esc(SHORT[c.id])+'</span>','num'])],camps.map(c=>{const d=done.filter(r=>r.campaignId===c.id);return '<tr><td><a href="#o-campaign-'+c.id+'">'+esc(c.name)+'</a></td><td class="num">'+d.length+'</td>'+compAverages(d,aRole).map(x=>scoreCell(x.score)).join('')+'</tr>';})),{cls:'flush'})
  :empty('No completed assessments for this role','Results appear as candidates submit.')));
  $$('[data-role]').forEach(b=>b.onclick=()=>{aRole=b.dataset.role;Org.analytics();});
};

const PERM_ROWS=[['View campaigns, candidates and reports',1,1,1],['Add notes and decisions',1,1,1],['Create campaigns and invite candidates',1,1,0],['Export results',1,1,0],['Invite and remove evaluators',1,1,0],['Manage administrators',1,0,0],['Edit organisation details',1,1,0]];
const ROLE_NAME={owner:'Owner',admin:'Administrator',evaluator:'Evaluator'};
Org.team=async()=>{
  const {members,invites}=await api('team'),owner=can('admins');
  view(header('Team',{sub:esc(S.user.org.name)})+
  panel('Members',tableOf([['Name'],['Role'],['','right']],members.map(m=>{const self=m.userId===S.user.id;return '<tr><td>'+esc(m.name)+(self?' <span class="muted small">(you)</span>':'')+'<div class="small muted">'+esc(m.email)+'</div></td><td>'+(owner&&!self?'<label class="sr" for="r'+m.userId+'">Role</label><select id="r'+m.userId+'" class="inline-select" data-role="'+m.userId+'">'+['owner','admin','evaluator'].map(r=>'<option value="'+r+'" '+(m.role===r?'selected':'')+'>'+ROLE_NAME[r]+'</option>').join('')+'</select>':ROLE_NAME[m.role])+'</td><td class="right">'+(!self&&(owner||(can('team')&&m.role==='evaluator'))?'<button class="btn ghost sm danger-text" data-remove="'+m.userId+'" data-name="'+esc(m.name)+'">Remove</button>':'')+'</td></tr>';})),{cls:'flush'})+
  (can('team')?'<div class="cols-2">'+`<form class="panel" id="tf"><h2>Invite a member</h2>${field('email','Work email','type="email" required')}${sel('trole','Role',owner?[['evaluator','Evaluator'],['admin','Administrator']]:[['evaluator','Evaluator']],'evaluator')}<button class="btn">Create invitation</button></form>`+
  panel('Pending invitations',invites.length?'<ul class="rows">'+invites.map(i=>'<li><span>'+esc(i.email)+'<span class="small muted"> · '+ROLE_NAME[i.role]+'</span></span><code>'+i.code+'</code><span class="nowrap"><button class="btn ghost sm" data-copy="'+i.code+'">'+icon('copy')+'Copy</button><button class="btn ghost sm danger-text" data-revoke="'+i.code+'">Revoke</button></span></li>').join('')+'</ul>':'<p class="muted small">No pending invitations.</p>')+'</div>':'')+
  '<details class="panel disclosure"><summary>Role permissions</summary>'+tableOf([['Permission'],['Owner','num'],['Administrator','num'],['Evaluator','num']],PERM_ROWS.map(r=>'<tr><td>'+r[0]+'</td>'+r.slice(1).map(v=>'<td class="num">'+(v?icon('check','ok'):'<span class="muted">—</span>')+'</td>').join('')+'</tr>'))+'</details>');
  $('#tf')&&($('#tf').onsubmit=act(async()=>{await api('inviteMember',{email:$('#email').value,role:$('#trole').value});toast('Invitation created');Org.team();}));
  $$('[data-copy]').forEach(b=>b.onclick=()=>copyText(S.server?location.origin+location.pathname+'#team-'+b.dataset.copy:b.dataset.copy));
  $$('[data-revoke]').forEach(b=>b.onclick=act(async()=>{await api('revokeInvite',{code:b.dataset.revoke});toast('Invitation revoked');Org.team();}));
  $$('[data-role]').forEach(s=>s.onchange=act(async()=>{await api('setMember',{userId:s.dataset.role,role:s.value});toast('Role updated');Org.team();}));
  $$('[data-remove]').forEach(b=>b.onclick=act(async()=>{if(!await confirmBox({title:'Remove '+b.dataset.name+'?',text:'They will lose access to this workspace immediately.',ok:'Remove',danger:true}))return;await api('setMember',{userId:b.dataset.remove,role:'remove'});toast('Member removed');Org.team();}));
};

Org.settings=async()=>{
  const o=S.user.org,edit=can('profile'),dis=edit?'':' disabled';
  view(header('Settings',{sub:edit?'':'Only owners and administrators can edit these details.'})+`<form class="panel form narrow-form" id="of"><h2>Organisation</h2>${field('oname','Name','required value="'+esc(o.name)+'"'+dis)}${field('industry','Industry','value="'+esc(o.industry)+'"'+dis)}${field('website','Website','value="'+esc(o.website)+'"'+dis,'Shown to candidates you invite.')}${edit?'<div class="form-actions"><button class="btn">Save changes</button></div>':''}</form>`);
  if(edit)$('#of').onsubmit=act(async()=>{await api('updateOrg',{name:$('#oname').value,industry:$('#industry').value,website:$('#website').value});await refreshUser();toast('Settings saved');route();});
};

const EXAMPLE={title:'Monthly revenue by region',brief:'Monthly revenue by region for 2026. Orders can be refunded.',code:"SELECT c.region,\n       MONTH(o.created_at) AS month,\n       SUM(o.amount) AS revenue\nFROM orders o\nJOIN customers c ON c.id = o.customer_id\nJOIN addresses a ON a.customer_id = c.id\nWHERE o.created_at BETWEEN '2026-01-01' AND '2026-12-31'\nGROUP BY c.region, MONTH(o.created_at);",flaws:[{lines:[6],name:'Joining addresses duplicates orders for customers with several addresses'},{lines:[3],name:'Refunded orders are still counted'},{lines:[7],name:'If created_at is a timestamp, most of 31 December is excluded'}]};
let studio={sc:EXAMPLE,sel:[],shown:false,generated:false};
Org.studio=async()=>{
  if(!can('studio'))return view(empty('Not available','Only owners and administrators can draft questions.'));
  const s=studio,sc=s.sc,all=sc.flaws.flatMap(f=>f.lines);
  view(header('Scenario builder',{sub:'Draft new flaw-detection questions. Have a subject expert check each answer key before use.'})+
  `<div class="panel"><div class="form-grid three">${sel('dom','Domain',['Full-stack development','Data analytics','Marketing','Finance','Operations'].map(x=>[x,x]),s.domain)}${sel('lvl','Level',['Foundation','Intermediate','Advanced'].map(x=>[x,x]),s.level||'Advanced')}<div class="field align-end"><button class="btn" id="gen" ${S.ai?'':'disabled'}>Generate draft</button></div></div>${S.ai?'':'<p class="hint">Generating drafts needs the live grading service. The example below still works.</p>'}</div>
  <div class="panel"><div class="panel-head"><h2>${esc(sc.title)}</h2>${badge(s.generated?'hold':'Closed',s.generated?'Draft, not reviewed':'Example')}</div><p class="muted">${esc(sc.brief)}</p><p class="instruction">Try it: select the lines with problems, then check.</p><div id="sc">${codeBlock(sc.code,{click:true,sel:s.sel,cls:s.shown?n=>s.sel.includes(n)?(all.includes(n)?'hit':'false'):all.includes(n)?'miss':'':null})}</div>${s.shown?'<ul class="checklist">'+sc.flaws.map(f=>'<li class="'+(f.lines.some(l=>s.sel.includes(l))?'ok':'no')+'">'+icon(f.lines.some(l=>s.sel.includes(l))?'check':'back')+'Line '+f.lines.join(', ')+': '+esc(f.name)+'</li>').join('')+'</ul>':'<button class="btn secondary sm" id="chk">Check answer</button>'}</div>`);
  $('#sc').onclick=e=>{const b=e.target.closest('[data-line]');if(!b||s.shown)return;const n=+b.dataset.line,k=s.sel.indexOf(n);k<0?s.sel.push(n):s.sel.splice(k,1);Org.studio();};
  $('#chk')&&($('#chk').onclick=()=>{s.shown=true;Org.studio();});
  $('#gen').onclick=act(async()=>{const b=$('#gen');b.disabled=true;b.textContent='Generating…';s.domain=$('#dom').value;s.level=$('#lvl').value;try{s.sc=await api('studio',{domain:s.domain,level:s.level});s.sel=[];s.shown=false;s.generated=true;toast('Draft ready');}finally{if(location.hash==='#o-studio')Org.studio();}});
};
