/*
 * Deterministic state-and-disclosure regression for interaction/index.html.
 * Executes the actual inline application script in a small DOM fixture.
 * Does not claim browser layout, native accessibility tree, focus or rendering.
 * Usage: node interaction/disclosure-state.cjs [path/to/index.html]
 */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto');
const html=fs.readFileSync(process.argv[2]||path.join(__dirname,'index.html'),'utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const kernel=script.slice(script.indexOf('const state={'),script.indexOf('const $=id'));
assert.equal(crypto.createHash('sha256').update(kernel).digest('hex'),'c5ab2baf154f22543914a84efa9b3da8572cbdf63caae88cbc45edb3dea1fd96','scheduler source unchanged from PR #7');
class El{
 constructor(tagName,attrs={}){
  Object.assign(this,{tagName,attrs,children:[],parent:null,_text:'',hidden:'hidden'in attrs,disabled:'disabled'in attrs,open:'open'in attrs,className:attrs.class||'',dataset:{preset:attrs['data-preset']},value:attrs.value||'',checked:'checked'in attrs});
  this.classList={toggle:(name,val)=>{const a=this.className.split(/\s+/).filter(Boolean).filter(c=>c!==name);if(val)a.push(name);this.className=a.join(' ')}};
  this.style={setProperty:()=>{}};
 }
 append(...children){for(const x of children){this.children.push(x);x.parent=this}}
 replaceChildren(...children){this.children=[];this._text='';this.append(...children)}
 get textContent(){return this._text+this.children.map(c=>c.textContent).join('')}
 set textContent(x){this._text=String(x);this.children=[]}
 setAttribute(k,v){this.attrs[k]=String(v)}
 getAttribute(k){return this.attrs[k]}
 removeAttribute(k){delete this.attrs[k]}
 addEventListener(){}
 click(){if(!this.disabled&&this.onclick)this.onclick()}
}
const root=new El('root');
const stack=[root],voids=new Set(['meta','link','input','br','hr','img','area','base','col','embed','param','source','track','wbr']);
for(const word of html.replace(/<style>[\s\S]*?<\/style>/,'').replace(/<script>[\s\S]*?<\/script>/,'').match(/<!--[^]*?-->|<![^>]*>|<\/?[a-z][^>]*>|[^<]+/gi)){
 if(word.startsWith('<!'))continue;
 if(word[0]!=='<'){stack.at(-1)._text+=word;continue}
 if(word.startsWith('</')){const name=word.slice(2,-1).trim().toLowerCase();assert.equal(stack.at(-1).tagName,name,'fixture expects explicitly balanced markup');stack.pop();continue}
 const m=word.match(/^<([a-z][\w-]*)([^>]*)>/i),tag=m[1].toLowerCase(),attrs={};
 for(const a of m[2].matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))attrs[a[1]]=a[2]??a[3]??a[4]??'';
 const el=new El(tag,attrs);stack.at(-1).append(el);if(!voids.has(tag)&&!word.endsWith('/>'))stack.push(el);
}
assert.equal(stack.length,1);
const flatten=el=>[el,...el.children.flatMap(flatten)];
for(const el of flatten(root))if(el.tagName==='select'&&el.children.length)el.value=el.children[0].attrs.value||el.children[0].textContent;
const get=id=>flatten(root).find(n=>n.attrs.id===id);
const find=selector=>{switch(selector){case '[data-preset]':return flatten(root).filter(n=>n.attrs['data-preset']);case '[data-preset=random]':return flatten(root).filter(n=>n.attrs['data-preset']==='random');case '#codePanel a':return flatten(get('codePanel')).filter(n=>n.tagName==='a');default:throw Error('fixture selector unsupported: '+selector)}};
let acceptReset=true;
const context={document:{getElementById:get,createElement:tag=>new El(tag),querySelectorAll:find,querySelector:s=>find(s)[0]},location:{pathname:'/interaction/index.html'},confirm:()=>acceptReset,console,setInterval:()=>1,clearInterval:()=>{}};
vm.createContext(context);vm.runInContext(script,context);
function visible(e){if(e.hidden)return false;if(e.parent&&e.parent.tagName==='details'&&!e.parent.open&&e.tagName!=='summary')return false;return !e.parent||visible(e.parent)}
const controls=()=>flatten(root).filter(e=>['button','input','select','textarea','summary','a'].includes(e.tagName)&&visible(e)&&!e.disabled&&e.parent.attrs.id!=='timeline');
const level=n=>get('levels').children[n].click();
const click=id=>get(id).click();
const clock=()=>get('clock').textContent;
const mode=()=>get('levelLabel').textContent;
const panels=()=>['predictPanel','metricsPanel','policyPanel','codePanel','buildPanel'].filter(id=>visible(get(id)));
const select=algorithm=>{get('algo').value=algorithm;get('algo').onchange({target:get('algo')})};
const first=controls().map(e=>e.textContent.trim()||e.attrs.id);
assert.ok(first.length<=8,JSON.stringify(first));assert.deepEqual(panels(),[]);assert.ok(!visible(get('levels'))&&!visible(get('play')));
assert.ok(get('timeline').children.every(tick=>tick.disabled));
click('next');click('next');const before=clock();
click('advance');assert.equal(clock(),before);assert.deepEqual(panels(),['predictPanel']);assert.equal(get('cpu').textContent,'?');assert.ok(get('next').disabled);
click('next');assert.equal(clock(),before);
get('transport').open=true;get('transport').ontoggle();
assert.ok(get('play').disabled&&get('seek').disabled&&get('timeline').children.every(t=>t.disabled));
click('skipPrediction');assert.match(get('predictionFeedback').textContent,/^Revealed:/);assert.ok(!get('next').disabled);click('next');assert.notEqual(clock(),before);assert.ok(get('next').disabled);
const third=clock();click('advance');assert.equal(clock(),third);assert.deepEqual(panels(),['metricsPanel','policyPanel']);assert.ok(get('quantumWrap').hidden);
level(3);assert.equal(clock(),third);assert.deepEqual(panels(),['metricsPanel','policyPanel','codePanel']);assert.ok(get('agingWrap').hidden&&get('preWrap').hidden);
select('RR');assert.ok(!get('quantumWrap').hidden&&get('agingWrap').hidden);click('next');const switched=clock();acceptReset=false;level(0);assert.equal(clock(),switched);assert.match(mode(),/Investigate/);
acceptReset=true;level(0);assert.match(clock(),/^t = 0 /);assert.match(mode(),/Observe/);
level(3);select('PRIORITY');assert.ok(get('quantumWrap').hidden&&!get('agingWrap').hidden&&!get('preWrap').hidden);
level(4);assert.deepEqual(panels(),['metricsPanel','policyPanel','codePanel','buildPanel']);
console.log(JSON.stringify({result:'PASS',openL0Controls:first.length,labels:first,compatibleTime:before,predictionBypassBlocked:true,explicitSkip:true,algorithmSpecificSettings:true,explicitIncompatibleReset:true,kernelSha256:crypto.createHash('sha256').update(kernel).digest('hex'),scope:'DOM-fixture state only'},null,2));
