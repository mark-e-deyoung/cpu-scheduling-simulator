const fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process'),crypto=require('node:crypto');
const html=fs.readFileSync('index.html','utf8'), start=html.indexOf('  function simulate('),end=html.indexOf('  function colorFor');
assert.ok(start>=0&&end>start);const kernel=html.slice(start,end);
const processes=[[1,0,5,1],[2,2,2,1],[3,3,1,1],[4,14,2,1]],quantum=2,cs=1;
const result=new Function('state',kernel+';return simulate')({csCost:cs,aging:false})('RR',processes.map(([id,arrival,burst,priority])=>({id,arrival,burst,priority})),quantum,false);
const labels=result.events.map(e=>typeof e.seg.pid==='number'?'P'+e.seg.pid:e.seg.pid);
const reference=cp.execFileSync('python3',['reference/scheduler.py','RR',String(quantum),String(cs),'0','0',...processes.map(x=>x.join(':'))],{encoding:'utf8'}).trim().split(',');
assert.deepEqual(labels,reference);assert.equal(result.events.length,result.makespan);
const lines=['admit arrivals; then requeue expired','if switching: charge one overhead tick','if ready is empty: idle','dispatch front; allocate quantum','execute one CPU tick','if remaining = 0: complete','else if quantum exhausted: defer requeue'];
const stages={switch:1,idle:2,dispatch:3,run:4,complete:5,expire:6};
const frames=result.events.map((e,i)=>{assert.equal(e.seg.start,i);const pid=labels[i];const selected=e.sorted.find(p=>'P'+p.p.id===pid);return {t:i,pid,kind:e.kind,stage:stages[e.kind],arrivals:e.arrivals.map(p=>'P'+p),candidates:e.sorted.map(p=>({pid:'P'+p.p.id,remaining:p.rem,wait:p.waited})),ready:e.sorted.filter(p=>'P'+p.p.id!==pid).map(p=>'P'+p.p.id),remaining:selected?selected.rem:null,detail:e.detail}});
for(const f of frames){assert.ok(Number.isInteger(f.stage));if(f.remaining!==null)assert.ok(f.remaining>0);}
const trace={schema:'cpu-scheduler-visual-v1',kernelSha256:crypto.createHash('sha256').update(kernel).digest('hex'),runtimeSha256:crypto.createHash('sha256').update(html).digest('hex'),policy:'RR',quantum,cs,processes,lines,frames,stats:result.stats,makespan:result.makespan,busy:result.busy};
fs.mkdirSync('evidence',{recursive:true});fs.writeFileSync('evidence/rr-trace.json',JSON.stringify(trace,null,2));const template=fs.readFileSync('visualization/browser-template.html','utf8');fs.writeFileSync('evidence/rr-interactive.html',template.replace('/* TRACE */ null',JSON.stringify(trace).replaceAll('<','\\u003c')));console.log('PASS authoritative '+frames.length+' ticks match independent Python; '+labels.join(','));
