/* Shared presentation helpers and components. No business rules here. */
const $=(s,el=document)=>el.querySelector(s), $$=(s,el=document)=>[...el.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=t=>t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
const ago=t=>{const d=Math.floor((Date.now()-t)/86400000);return d<1?'Today':d===1?'Yesterday':d+' days ago';};
const pct=(a,b)=>b?Math.round(100*a/b):0;
const mean=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length):null;

/* ---------- icons (24px stroke) ---------- */
const ICONS={home:'<path d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z"/>',clipboard:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM9 12h6M9 16h4"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .7 3.2 2.5 3.6 5.2"/>',
  chart:'<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',layers:'<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5"/>',
  team:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M19 8v6M16 11h6"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
  award:'<circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 8 5-3 5 3-1.5-8"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.2-6 8-6s7 2 8 6"/>',
  logout:'<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',plus:'<path d="M12 5v14M5 12h14"/>',download:'<path d="M12 4v11m-4-4 4 4 4-4M5 20h14"/>',
  back:'<path d="M15 6l-6 6 6 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',check:'<path d="m5 12 5 5 9-10"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',compare:'<path d="M8 4v16M16 4v16M4 8h8M12 16h8"/>'};
const icon=(n,cls='')=>'<svg class="ic '+cls+'" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+ICONS[n]+'</svg>';

/* ---------- small components ---------- */
const STATUS_TONE={'Not Started':'neutral','In Progress':'info','Completed':'success','Expired':'danger','Open':'success','Closed':'neutral',advance:'success',hold:'warning',decline:'danger',pass:'success',fail:'warning'};
const DECISION={advance:'Advance',hold:'Hold',decline:'Decline'};
const badge=(s,label)=>'<span class="badge '+(STATUS_TONE[s]||'neutral')+'">'+esc(label||s)+'</span>';
const decisionBadge=d=>d?badge(d,DECISION[d]):'<span class="muted">—</span>';
const heat=v=>v===null||v===undefined?'':v>=70?'h2':v>=50?'h1':'h0';
const scoreCell=v=>'<td class="num"><span class="score-pill '+heat(v)+'">'+(v??'—')+'</span></td>';
const empty=(title,text,action='')=>'<div class="empty"><p class="empty-title">'+esc(title)+'</p>'+(text?'<p>'+esc(text)+'</p>':'')+action+'</div>';
const meter=(v,label)=>'<div class="meter" role="img" aria-label="'+esc(label)+'"><i style="width:'+Math.max(0,Math.min(100,v||0))+'%"></i></div>';
const kpis=list=>'<div class="kpis">'+list.map(([v,l])=>'<div><span class="kpi-label">'+esc(l)+'</span><span class="kpi-value">'+esc(v)+'</span></div>').join('')+'</div>';
const header=(title,{sub='',actions='',back=null}={})=>(back?'<a class="back" href="#'+back[0]+'">'+icon('back')+esc(back[1])+'</a>':'')+
  '<div class="page-head"><div><h1>'+title+'</h1>'+(sub?'<p class="sub">'+sub+'</p>':'')+'</div>'+(actions?'<div class="actions">'+actions+'</div>':'')+'</div>';
const panel=(title,body,{actions='',cls=''}={})=>'<section class="panel '+cls+'">'+(title?'<div class="panel-head"><h2>'+title+'</h2>'+actions+'</div>':'')+body+'</section>';
const dl=rows=>'<dl class="kv">'+rows.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+v+'</dd>').join('')+'</dl>';
const compRows=list=>'<table class="comp"><tbody>'+list.map(c=>'<tr><td>'+esc(c.name)+'</td><td class="bar-cell">'+(c.score===null?'':meter(c.score,c.name+' '+c.score))+'</td><td class="num">'+(c.score??'<span class="muted small">Not assessed</span>')+'</td></tr>').join('')+'</tbody></table>';
const METHOD={auto:'Automatic check',ai:'Rubric, AI-graded',keyword:'Rubric, keyword match (provisional)',preset:'Sample grade',rubric:'Rubric'};
const SHARING={full:'Score, competency breakdown and answer review',summary:'Score and competency breakdown',none:'Not shared with the candidate'};
const CAT={'AI Response Evaluation':'Response evaluation','Flaw Detection':'Flaw detection','AI-Assisted Coding':'Coding task','AI-Assisted Analysis':'Analysis task',
  'Prompt & Task Decomposition':'Task brief','AI-Assisted Debugging':'Diagnosis','AI-Assisted Diagnosis':'Diagnosis','Technical Judgment':'Judgment','Strategic Judgment':'Judgment'};
const catLabel=c=>CAT[c]||c;

function toast(msg,bad){const t=$('#toast');t.innerHTML=icon(bad?'back':'check')+'<span>'+esc(msg)+'</span>';t.className=bad?'show bad':'show';clearTimeout(toast.h);toast.h=setTimeout(()=>t.className='',3600);}
function confirmBox({title,text='',ok='Confirm',danger=false}){
  return new Promise(res=>{const d=document.createElement('div');d.className='modal';
    d.innerHTML='<div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlgT"><h2 id="dlgT">'+esc(title)+'</h2>'+(text?'<p>'+text+'</p>':'')+'<div class="dialog-actions"><button class="btn secondary" data-r="0">Cancel</button><button class="btn'+(danger?' danger':'')+'" data-r="1">'+esc(ok)+'</button></div></div>';
    const prev=document.activeElement;document.body.append(d);d.querySelector('[data-r="1"]').focus();
    const close=v=>{d.remove();if(prev&&prev.focus)prev.focus();res(v);};
    d.onclick=e=>{if(e.target===d)return close(false);const b=e.target.closest('[data-r]');if(b)close(b.dataset.r==='1');};
    d.onkeydown=e=>{if(e.key==='Escape')close(false);};});
}
async function copyText(text){try{await navigator.clipboard.writeText(text);toast('Copied to clipboard');}catch(e){toast('Could not copy. Select the text and copy it.',true);}}
async function download(filename,data,type){
  try{if(window.claude&&window.claude.use){const d=await window.claude.use('downloads');if(d){await d.save({filename,data});return;}}
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=filename;a.click();
  }catch(e){toast('The download did not complete.',true);}
}
const csv=rows=>rows.map(r=>r.map(v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}).join(',')).join('\r\n');
const sel=(id,label,opts,val,attrs='')=>'<div class="field"><label for="'+id+'">'+label+'</label><select id="'+id+'" '+attrs+'>'+opts.map(o=>'<option value="'+esc(o[0])+'"'+(String(val)===String(o[0])?' selected':'')+'>'+esc(o[1])+'</option>').join('')+'</select></div>';
const field=(id,label,attrs='',hint='')=>'<div class="field"><label for="'+id+'">'+label+'</label><input id="'+id+'" '+attrs+'>'+(hint?'<p class="hint">'+hint+'</p>':'')+'</div>';

function codeBlock(code,o={}){
  return '<div class="code'+(o.wrap?' wrap':'')+'">'+code.split('\n').map((l,i)=>{const n=i+1,on=(o.sel||[]).includes(n),cls=o.cls?o.cls(n):(on?'sel':'');
    const tag=o.click?'button type="button" data-line="'+n+'" aria-pressed="'+on+'"':'div';
    return '<'+tag+' class="ln '+cls+'"><b>'+n+'</b><span>'+esc(l)+' </span></'+(o.click?'button':'div')+'>';}).join('')+'</div>';
}
const tableHtml=t=>'<div class="table-wrap bordered"><table class="data"><thead><tr>'+t[0].map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+t.slice(1).map(r=>'<tr>'+r.map(c=>'<td'+(typeof c==='number'?' class="num"':'')+'>'+esc(typeof c==='number'?c.toLocaleString('en-US'):c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';

const SERIES=['var(--primary)','#c2571a','#14855f','#8b3fb8'];
const SHORT={eval:'Evaluation',crit:'Critical thinking',detect:'Detection',tech:'Judgment',collab:'Collaboration',verify:'Verification',decomp:'Decomposition'};
function radar(series,pass=70){
  const ids=series[0].comp.filter(c=>c.score!==null).map(c=>c.id);if(ids.length<3)return '';
  const C=[210,170],R=110,pt=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/ids.length;return [C[0]+Math.cos(a)*R*v/100,C[1]+Math.sin(a)*R*v/100];};
  const poly=f=>ids.map((id,i)=>pt(i,f(id)).join(',')).join(' ');
  return '<svg class="radar" viewBox="-50 0 520 340" role="img" aria-label="Competency chart">'+[25,50,75,100].map(v=>'<polygon points="'+poly(()=>v)+'" fill="none" stroke="var(--border)"/>').join('')+
    '<polygon points="'+poly(()=>pass)+'" fill="none" stroke="var(--muted)" stroke-dasharray="3 4"/>'+
    series.map((s,k)=>'<polygon points="'+poly(id=>s.comp.find(c=>c.id===id)?.score||0)+'" fill="'+SERIES[k]+'" fill-opacity="'+(series.length>1?.06:.14)+'" stroke="'+SERIES[k]+'" stroke-width="2"/>').join('')+
    ids.map((id,i)=>{const [x,y]=pt(i,124),an=Math.abs(x-C[0])<20?'middle':x>C[0]?'start':'end';return '<text x="'+x+'" y="'+(y+4)+'" text-anchor="'+an+'">'+SHORT[id]+'</text>';}).join('')+'</svg>';
}

/* Result profile, used by both portals. */
function profileHtml(r){
  const s=r.summary,seen=s.comp.filter(c=>c.score!==null),sorted=[...seen].sort((a,b)=>b.score-a.score);
  const strong=sorted.filter(c=>c.score>=60).slice(0,3),weak=[...sorted].reverse().filter(c=>c.score<75).slice(0,3);
  const list=(a,none)=>a.length?'<ul class="plain">'+a.map(c=>'<li><span>'+esc(c.name)+'</span><span class="num">'+c.score+'</span></li>').join('')+'</ul>':'<p class="muted small">'+none+'</p>';
  return (s.methods.includes('keyword')?'<div class="notice">Some written answers were scored by keyword matching. Treat those points as provisional.</div>':'')+
  '<section class="panel score-summary"><div class="score-main"><span class="kpi-label">Overall score</span><div class="big-score">'+s.overall+'<span>/100</span></div>'+
    '<div class="row">'+badge(s.passed?'pass':'fail',s.verdict)+'<span class="muted small">'+s.band+' · Pass mark '+s.pass+', no competency below 50</span></div></div>'+
    '<div class="score-side"><div><span class="kpi-label">Strengths</span>'+list(strong,'None at 60 or above yet.')+'</div><div><span class="kpi-label">Focus areas</span>'+list(weak,'Nothing below 75.')+'</div></div></section>'+
  '<div class="cols-2">'+panel('Competencies',compRows(s.comp))+panel('Profile',radar([s],s.pass)+'<p class="hint center">Dashed line shows the pass mark.</p>')+'</div>'+
  panel('Recommended next steps','<ol class="steps">'+(weak.map(c=>'<li><b>'+esc(c.name)+'.</b> '+esc(c.rec)+'</li>').join('')||'<li>Try the advanced scenarios.</li>')+'</ol>'+
    (s.overconfident.length?'<p class="small warn-text">Rated "high confidence" on '+s.overconfident.length+' answer(s) that scored under 60.</p>':''));
}

function reviewHtml(rep,who){
  const Your=who==='candidate'?'Your':'Their';
  return rep.scenarios.map(({item:it,answer:a,result:r},k)=>{let mine='';
    const optName=v=>{const o=(it.options||[]).find(o=>o[0]===v);return o?o[1]:'None';};
    if(it.options){mine+=dl([[Your+' choice',esc(optName(a.choice))],['Strongest option',esc(optName(it.answer))]])+'<details class="inline"><summary>Show options</summary>'+it.options.map(o=>'<h3>'+esc(o[1])+'</h3>'+(it.type==='arch'?'<p>'+esc(o[2])+'</p>':codeBlock(o[2],{wrap:it.prose}))).join('')+'</details>';}
    if(it.verdicts){const v=x=>(it.verdicts.find(y=>y[0]===x)||[,'None'])[1];mine+=dl([[Your+' verdict',esc(v(a.verdict))],['Correct verdict',esc(v(it.answer))]]);}
    if(it.flaws){const all=it.flaws.flatMap(f=>f.lines),sel=a.lines||[];
      mine+=codeBlock(it.code,{wrap:it.prose,cls:n=>{const f=it.flaws.find(f=>f.lines.includes(n));if(sel.includes(n))return all.includes(n)?'hit':'false';return f&&!f.lines.some(l=>sel.includes(l))?'miss':'';}})+
      '<p class="legend"><i class="hit"></i>Flagged correctly <i class="miss"></i>Missed <i class="false"></i>Flagged, not a problem</p><ul class="checklist">'+it.flaws.map(f=>{const ok=f.lines.some(l=>sel.includes(l));return '<li class="'+(ok?'ok':'no')+'">'+icon(ok?'check':'back')+esc(f.name)+' <span class="muted">line '+f.lines.join(', ')+'</span></li>';}).join('')+'</ul>';}
    (it.fields||[]).forEach(f=>mine+='<p class="kpi-label">'+esc(f[1])+'</p><p class="answer">'+(esc(a[f[0]])||'<span class="muted">No answer</span>')+'</p>');
    const msgs='<p class="kpi-label">Messages to the assistant</p>'+((a.chat||[]).filter(m=>m.role==='user').map(m=>'<p class="answer small">'+esc(m.content)+'</p>').join('')||'<p class="muted small">None</p>');
    const ticks=(list,f)=>'<ul class="checklist">'+list.map(f).join('')+'</ul>';
    if(it.type==='work'){mine+=tableHtml(it.table)+'<p class="kpi-label">Draft provided</p><p class="answer">'+esc(it.draft)+'</p><p class="kpi-label">Figure checks</p>'+ticks(r.tests||[],t=>'<li class="'+(t.ok?'ok':'no')+'">'+icon(t.ok?'check':'back')+esc(t.name)+' <span class="muted">expected '+esc(t.expected)+'</span></li>')+
      '<p class="kpi-label">Planted errors</p>'+ticks(it.errors,(x,i)=>{const ok=(r.caught||[]).includes(i);return '<li class="'+(ok?'ok':'no')+'">'+icon(ok?'check':'back')+esc(x)+'</li>';})+msgs;}
    if(it.type==='code'){mine+='<p class="kpi-label">Submitted code</p><pre>'+esc(a.code||it.starter)+'</pre><p class="kpi-label">Submitted tests</p><pre>'+esc(a.tests||'')+'</pre>'+msgs;
      if(r.hidden?.results)mine+='<p class="kpi-label">Hidden tests</p>'+ticks(r.hidden.results,t=>'<li class="'+(t.ok?'ok':'no')+'">'+icon(t.ok?'check':'back')+esc(t.name)+'</li>');
      if(r.mutation?.caught.length)mine+='<p class="kpi-label">Planted bugs</p>'+ticks(r.mutation.caught,t=>'<li class="'+(t.ok?'ok':'no')+'">'+icon(t.ok?'check':'back')+(t.ok?'Caught: ':'Missed: ')+esc(t.name)+'</li>');}
    return '<details class="review"><summary><span class="q-num">'+(k+1)+'</span><span class="q-title"><b>'+esc(it.title)+'</b><span class="muted small">'+catLabel(it.cat)+' · '+it.level+'</span></span><span class="score-pill '+heat(r.score)+'">'+r.score+'</span></summary>'+
      '<div class="review-body"><p class="muted">'+esc(it.brief)+'</p><div class="cols-2"><div>'+mine+'</div><div><div class="model"><p class="kpi-label">Model answer</p><p>'+esc(it.expected)+'</p></div>'+
      '<p class="kpi-label">Scoring</p>'+r.signals.map(s=>'<div class="signal s'+(s.score>=.75?2:s.score>.25?1:0)+'"><div class="row between"><b class="small">'+esc(s.label)+'</b><span class="num small">'+Math.round(s.score*100)+'%</span></div><div class="small muted">'+esc(s.note)+'</div>'+(s.evidence?'<div class="small">“'+esc(s.evidence)+'”</div>':'')+'<div class="hint">'+METHOD[s.method]+' · '+esc(s.counts.join(', '))+'</div></div>').join('')+'</div></div></div></details>';}).join('');
}
function reportDocument(r){
  const s=r.summary;
  return '<!doctype html><meta charset="utf-8"><title>Assessment report</title><body style="font:14px/1.5 system-ui;max-width:680px;margin:32px auto;padding:0 16px;color:#101828"><h1 style="font-size:22px">Assessment report</h1><p>'+esc(r.name)+' · '+esc(r.role)+'<br>'+esc(r.org)+' · '+esc(r.campaign)+' · '+day(r.completedAt)+'</p><h2 style="font-size:18px">'+s.overall+'/100 · '+s.band+' · '+s.verdict+'</h2><table cellpadding="6" style="border-collapse:collapse">'+s.comp.map(c=>'<tr style="border-bottom:1px solid #e4e7ec"><td>'+esc(c.name)+'</td><td style="text-align:right">'+(c.score??'Not assessed')+'</td></tr>').join('')+'</table><p style="color:#667085;font-size:12px;margin-top:24px">Prototype assessment, not yet validated for hiring decisions. Scoring: '+s.methods.map(m=>METHOD[m]).join(', ')+'.</p>';
}
