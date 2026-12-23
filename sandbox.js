/* ---------- code sandbox (Web Worker, hard timeout) ---------- */
function runSandbox(code, tests, fn='createRateLimiter'){
  return new Promise(resolve=>{
    const src = "const assert=(c,m)=>{if(!c)throw new Error(m||'assertion failed')};\n"+
      "const __out=[];\nlet __f;\ntry{__f=(function(){\n"+code+"\n;return "+fn+";})();}catch(e){postMessage({error:String(e.message||e)});}\n"+
      "if(__f){"+tests.map((t,i)=>"try{(function("+fn+"){\n"+t[1]+"\n})(__f);__out.push({name:"+JSON.stringify(t[0])+",ok:true});}catch(e){__out.push({name:"+JSON.stringify(t[0])+",ok:false,msg:String(e.message||e)});}\n").join('')+"postMessage({results:__out});}";
    let url,w,done=false;
    const end=r=>{if(done)return;done=true;clearTimeout(timer);w&&w.terminate();url&&URL.revokeObjectURL(url);resolve(r);};
    const timer=setTimeout(()=>end({error:'Timed out after 3 s (possible infinite loop)'}),3000);
    try{url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}));w=new Worker(url);
      w.onmessage=e=>end(e.data);w.onerror=e=>{e.preventDefault();end({error:e.message||'Syntax error'});};
    }catch(e){end({error:'Code sandbox unavailable in this browser: '+e.message});}
  });
}
