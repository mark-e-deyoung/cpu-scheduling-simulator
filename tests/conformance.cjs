const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const html=fs.readFileSync('index.html','utf8');
const src=html.slice(html.indexOf('  function simulate('),html.indexOf('  function colorFor'));
const sim=(p,q,cs,aging,pre,rows)=>new Function('state',src+';return simulate')({csCost:cs,aging})(p,rows.map(([id,arrival,burst,priority])=>({id,arrival,burst,priority})),q,pre);
const trace=r=>r.events.map(e=>typeof e.seg.pid==='number'?'P'+e.seg.pid:e.seg.pid).join(',');
const fixture=[[1,0,1,1],[2,0,1,1],[3,10,1,1]];
assert.equal(trace(sim('FCFS',2,3,false,false,fixture)),'P1,CS,CS,CS,P2,IDLE,IDLE,IDLE,IDLE,IDLE,P3');
assert.equal(trace(sim('RR',2,0,false,false,[[1,0,5,1],[2,2,1,1]])),'P1,P1,P2,P1,P1,P1');
const sjf=sim('SJF',2,2,false,false,[[1,0,1,1],[2,0,2,1],[3,0,5,1],[4,4,1,1]]);
assert.equal(sjf.stats[3].completion,8);
const aged=sim('PRIORITY',2,0,true,true,[[1,0,20,1],[2,0,1,2]]);
assert.equal(aged.stats[1].resp,10);
const results=[],input=[];let seed=20261223;
const rand=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;
for(let i=0;i<80;i++){
 const rows=i===0?fixture:Array.from({length:1+rand(8)},(_,n)=>[n+1,rand(12),1+rand(20),1+rand(9)]);
 for(const p of ['FCFS','SJF','SRTF','RR','PRIORITY'])for(const pre of p==='PRIORITY'?[false,true]:[false]){
  const q=1+rand(8),cs=rand(4),aging=p==='PRIORITY'&&!!rand(2),r=sim(p,q,cs,aging,pre,rows);
  assert.equal(r.events.length,r.makespan);assert.equal(r.events.filter(e=>typeof e.seg.pid==='number').length,r.busy);
  r.stats.forEach(s=>{assert.equal(s.tat-s.burst,s.wait);assert.ok(s.resp>=0);assert.equal(r.events.filter(e=>e.seg.pid===s.id).length,s.burst)});
  for(const e of r.events)if(e.seg.pid==='IDLE')assert.equal(e.sorted.length,0);
  input.push([p,q,cs,+aging,+pre,...rows.map(x=>x.join(':'))].join(' '));results.push(trace(r));
 }
}
for(const [exe,args] of [['python3',['reference/scheduler.py']],['java',['reference/Scheduler.java']]]){
 const out=cp.execFileSync(exe,args,{input:input.join('\n')+'\n',encoding:'utf8',maxBuffer:10*1024*1024});
 assert.deepEqual(out.trim().split('\n'),results);
 console.log(exe+' '+results.length+' traces matched');
}
console.log('PASS '+results.length+' cross-language workloads plus four golden regressions');
