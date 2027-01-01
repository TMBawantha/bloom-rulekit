'use strict'
const $=id=>document.getElementById(id), esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const types=['expenses','seats','teams','checklist','vote'],names=['Dinner','Vehicle seats','Teams','Party checklist','Voting']
const samples=[
 ['Split dinner expenses','Rice 3600\nJuice 900'],
 ['Van seats','Van 3\nCar 2'],
 ['Two teams','Green\nOrange'],
 ['Birthday party','Cake\nDecorations\nPlaylist'],
 ['Vote for a venue','Park\nBeach\nCafé']]
const blank=()=>({title:'',people:'',items:'',kind:-1,history:[],active:null})
const key='bloom.web.1'
let saved,db,b,draft,mode
const unreadable='Cannot read saved plans. Check browser storage before retrying.'
function validSnapshot(snapshot){
 if(snapshot===null)return true
 const {i,people,rows,done,votes}=snapshot??{}
 const bounded=list=>Array.isArray(list)&&list.length>0&&list.length<=100
 const index=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length
 if(!index(i,types)||!bounded(people)||!people.every(x=>typeof x==='string')||
    !bounded(rows)||!rows.every(row=>typeof row?.label==='string'))return false
 if(i===0){
  const {source}=snapshot
  if(!Array.isArray(source)||source.length!==3||!source.every(x=>typeof x==='string'))return false
  const names=split(source[1],/[,\n]/),lines=split(source[2])
  if(names.length!==people.length||new Set(names).size!==names.length||
     names.some((name,j)=>name!==people[j])||lines.length!==rows.length||
     new Set(lines).size!==lines.length)return false
  if(!lines.every((line,j)=>{
   const parsed=parseRow(i,line)
   return parsed.valid&&parsed.label===rows[j].label&&parsed.n===rows[j].n
  }))return false
 }
 if(i<2)return rows.every(row=>Number.isSafeInteger(row.n)&&row.n>0&&row.n<=1e12&&
   (i===1||(index(row.payer,people)&&Array.isArray(row.skip)&&row.skip.length<people.length&&
    row.skip.every(n=>index(n,people)))))
 if(i===3)return Array.isArray(done)&&done.every(n=>index(n,rows))
 if(i===4)return Array.isArray(votes)&&votes.length===people.length&&votes.every(n=>n===-1||index(n,rows))
 return true
}
function readPlans(raw){
 if(raw===null)return {index:0,list:[blank()]}
 const data=JSON.parse(raw)
 if(!Array.isArray(data?.list)||!Number.isInteger(data.index)||!data.list[data.index]||
    !data.list.every(plan=>Array.isArray(plan?.history)&&
      validSnapshot(plan.active)&&plan.history.every(validSnapshot)&&
      [plan.title,plan.people,plan.items].every(value=>typeof value==='string')))
  throw Error(unreadable)
 return data
}
function startEditor(){
 try{
  const raw=localStorage.getItem(key)
  db=readPlans(raw)
  saved=raw
  b=db.list[db.index]
 }catch{
  $('boards').disabled=true
  $('msg').textContent=unreadable
  return false
 }
 $('boards').disabled=false
 render()
 return true
}
function restore(message){
 db=readPlans(saved)
 b=db.list[db.index]
 if($('review').open)$('review').close()
 render()
 $('msg').textContent=message
}
function save(message=''){
 try{
  const latest=localStorage.getItem(key)
  if(latest!==saved){
   try{readPlans(latest)}catch{
    restore(unreadable)
    return false
   }
   saved=latest
   restore('Another tab changed these plans. Latest version loaded. Review your edit again.')
   return false
  }
  db.revision=(db.revision??0)+1
  const value=JSON.stringify(db)
  localStorage.setItem(key,value)
  saved=value
  $('msg').textContent=message
  return true
 }catch{
  restore('Could not save. The last saved version has been restored.')
  return false
 }
}
const split=(s,re=/\n/)=>s.split(re).map(x=>x.trim()).filter(Boolean)
function data(){return {people:split(b.people,/[,\n]/),items:split(b.items)}}
function infer(){
 const s=(b.title+' '+b.items).toLowerCase()
 return [/dinner|split|expense|bill/,/van|seat|bus|car\b|trip/,/team|group/,/party|task|check/,/vot|poll/].findIndex(r=>r.test(s))
}
function suggested(){let k=infer();return b.kind>=0?b.kind:k>=0?k:/\d$/.test(b.items.trim())?0:b.items.trim()?3:2}
const opts=(arr,n)=>arr.map((x,i)=>`<option value="${i}" ${i===n?'selected':''}>${esc(x)}</option>`).join('')
const hints=['One expense per line, e.g. Rice 1200. Use LKR.','One vehicle and available seat count per line, e.g. Van 5.','One team name per line. Leave empty for two teams.','One task per line.','One voting option per line.']
function planStatus(plan){
 if(!plan.active)return 'Draft'
 const current=[plan.title,plan.people,plan.items]
 return JSON.stringify(plan.active.source)===JSON.stringify(current)?'Applied':'Review needed'
}
function updateGroup(){
 if(!b.group)return
 document.querySelectorAll('[data-plan]').forEach(el=>{
  const i=Number(el.dataset.plan), plan=db.list[i]
  el.textContent=(plan.title||'Canvas '+(i+1))+' · '+planStatus(plan)
 })
}
function render(){
 $('boards').innerHTML=opts(db.list.map((x,i)=>x.title||'Canvas '+(i+1)),db.index)+'<option value="new">＋ New canvas</option>'
 $('app').innerHTML=`<div class=row><span class=tag>${b.sample?'Sample · ':''}Local canvas</span><button id=undo ${!b.history.length?'disabled':''}>↶ Undo</button></div>
 <h1>${b.active?'Your group plan':'What’s the plan?'}</h1>
 <small>English · Saved in this browser</small>
 <section><div class=row><strong>Group plans</strong><button id=link>＋ Related plan</button></div>
 <small>${b.group?'People edits affect every linked plan. Review each plan to update its results.':'Start another plan with the same people and its own items.'}</small>
 <div class=samples>${db.list.map((x,i)=>b.group&&x.group===b.group?`<button data-plan="${i}" ${x===b?"disabled":""}>${esc(x.title||'Canvas '+(i+1))}</button>`:'').join('')}</div>
 ${b.group?'<button id=detach>Unlink this plan and keep its people</button>':''}</section>
 ${b.active?'<section id=result></section>':''}
 <section><label>Plan name<input id=title maxlength=100 placeholder="Split dinner expenses" value="${esc(b.title)}"></label>
 <label>People <small>· comma separated</small><textarea rows=2 id=people placeholder="Nila, Ravi, Mal">${esc(b.people)}</textarea></label>
 <label>Items <small>· one per line</small><textarea rows=3 id=items placeholder="Rice 1200&#10;Tea 300">${esc(b.items)}</textarea></label>
 <small id=hint></small></section>
 <section class=mint><span class=tag id=reason></span><select aria-label="Plan type" id=kind></select><button class=action id=open>Review plan →</button></section>
 <div class=tag>Try a sample · opens separately</div><div class=samples>${names.map((x,i)=>`<button data-s="${i}">${x}</button>`).join('')}</div>
 <details><summary>Preview planner JSON</summary><p>Only the plan type is read. Nothing is sent or run.</p><label>Proposal<textarea id=json placeholder='{"type":"expenses"}'></textarea></label><small>${types.join(' · ')}</small><button id=preview class=action>Preview proposal</button></details>
 <p id=error role=alert></p>`
 if(b.active)show()
 function suggest(){
 let i=suggested()
 if(!b.title.trim()&&!b.items.trim()&&!b.people.trim()&&b.kind<0){$('kind').innerHTML='<option value="-1">Choose a plan</option>'+opts(names,-1);$('hint').textContent='Add a name or items to get a suggestion.';$('reason').textContent='Plan type';return}
 $('kind').innerHTML=opts(names,i)
 $('reason').textContent=b.kind>=0?'Your choice':infer()>=0?'Suggested from your words':'Suggested from your list'
 $('hint').textContent=hints[i]
 }
 suggest()
 for(let id of ['title','people','items'])$(id).oninput=e=>{
 b[id]=e.target.value
 if(id==='people'&&b.group){
  for(const plan of db.list)if(plan.group===b.group)plan.people=b.people
 }
 if(id==='title')$('boards').selectedOptions[0].textContent=b.title||'Canvas '+(db.index+1)
 updateGroup();suggest();if(save()&&b.active)$('stale').hidden=false
 }
 $('kind').onchange=e=>{b.kind=+e.target.value;suggest();save()}
 $('open').onclick=()=>openReview(suggested())
 $('preview').onclick=()=>{
 let i=-1
 try{let obj=JSON.parse($('json').value);if(Object.keys(obj).length===1)i=types.indexOf(obj.type)}catch{}
 if(i<0)return fail('Use only a supported type, for example {"type":"vote"}.')
 openReview(i)
 }
 document.querySelectorAll('[data-s]').forEach(el=>el.onclick=()=>{let i=+el.dataset.s;add({...blank(),sample:true,title:samples[i][0],people:'Nila, Ravi, Mal, Dev, Asha',items:samples[i][1]})})
 updateGroup()
 if(b.group)$('detach').onclick=()=>{
  const peers=db.list.filter(x=>x!==b&&x.group===b.group)
  delete b.group
  if(peers.length===1)delete peers[0].group
  if(save('Plan unlinked. People and results kept.'))render()
 }
 $('link').onclick=()=>{
  const {people}=data()
  if(!people.length||people.length>100||new Set(people).size!==people.length)
   return fail('Enter 1 to 100 distinct people before linking a plan.')
  b.group??=db.list.length+1
  add({...blank(),people:b.people,group:b.group})
 }
 document.querySelectorAll('[data-plan]').forEach(el=>el.onclick=()=>switchTo(+el.dataset.plan))
 $('undo').onclick=function undo(){
  if($('undo').onclick!==undo||!b.history.length)return
  b.active=b.history.pop()
  if(save('Undone. Your lists are unchanged.'))render()
 }
}
function add(x){db.index=db.list.push(x)-1;switchTo(db.index)}
function switchTo(i){db.index=i;b=db.list[i];save();render();window.scrollTo(0,0)}
$('boards').onchange=e=>e.target.value==='new'?add(blank()):switchTo(+e.target.value)
function fail(t){$('error').textContent=t;$('error').scrollIntoView({block:'center'})}
// Remap from the applied snapshot, never from the editable text or history.
function carryChoices(old,next){
 if(!old)return ''
 if(old.i!==next.i)return 'Changing plan type replaces the current plan and its choices.'
 const person=old.people.map(name=>next.people.indexOf(name))
 const keys=a=>a.i===0?split(a.source[2]):a.rows.map(r=>r.label)
 const incoming=keys(next)
 const item=keys(old).map((key,j)=>{
  const exact=incoming.indexOf(key)
  if(exact>=0||next.i!==0)return exact
  // A price edit is safe only for a unique expense label on both sides.
  const same=r=>r.label===old.rows[j].label
  return old.rows.filter(same).length===1&&next.rows.filter(same).length===1?next.rows.findIndex(same):-1
 })
 const missing=[]
 person.forEach((k,j)=>{
  if(k<0)missing.push(old.people[j])
  else if(next.i===4)next.votes[k]=item[old.votes[j]]??-1
 })
 item.forEach((k,j)=>{
  const prev=old.rows[j]
  if(k<0){missing.push(keys(old)[j]);return}
  if(next.i===3&&old.done.includes(j))next.done.push(k)
  if(next.i===0){
   const row=next.rows[k]
   row.payer=person[prev.payer]>=0?person[prev.payer]:0
   row.skip=prev.skip.map(x=>person[x]).filter(x=>x>=0)
  }
 })
 return missing.length?'No match for '+missing.join(', ')+'. Applying drops their previous choices.'+
  (next.i===0?' Check exclusions and payers. Missing payers default to '+next.people[0]+'.':''):''
}
function parseRow(i,x){
 let m=x.match(/^(.+?)\s+(\d+(?:\.\d{1,2})?)$/)
 return i<2&&m?{label:m[1],n:Math.round(Number(m[2])*(i===0?100:1)),skip:[],payer:0,valid:i===0||!m[2].includes('.') }:{label:x}
}
function openReview(i){
 let {people,items}=data()
 if(!people.length||new Set(people).size!==people.length)return fail('Add people with distinct names.')
 if(i===2&&!items.length)items=['A','B']
 if(!items.length||([2,4].includes(i)&&items.length<2)||new Set(items).size!==items.length)return fail('Add distinct items. Teams and voting need at least two options.')
 if(people.length>100||items.length>100)return fail('Use up to 100 people and 100 items.')
 const rows=items.map(x=>parseRow(i,x))
 if(i<2&&rows.some(r=>!r.valid||!r.n||r.n>1e12))return fail(hints[i]+' Enter positive numbers without commas.')
 if(i===1&&new Set(rows.map(r=>r.label)).size!==rows.length)return fail('Give each vehicle a distinct name before its seat count.')
 const base=saved,canvas=b
 mode=i
 draft={i,people,rows,votes:people.map(()=>-1),done:[],source:[b.title,b.people,b.items]}
 const warning=carryChoices(b.active,draft)
 if(!b.active&&i===0&&b.sample&&b.items===samples[0][1]){
  const payer=people.indexOf('Ravi'),excluded=people.indexOf('Asha')
  if(payer>=0)rows[1].payer=payer
  if(excluded>=0)rows[1].skip=[excluded]
 }
 $('error').textContent=''
 $('review').innerHTML=`<div class=row><span class=tag>Preview only</span><button id=back>Back</button></div><h2 id=heading>${names[i]}</h2>
 <p>${['Each payer gets full credit. Excluded people skip that item. Extra cents go in list order.','Seats fill in list order. Drivers are outside the list.','People alternate teams in list order.','Check off tasks after applying.','Each person can pick one option after applying. Votes are visible.'][i]}</p>
 ${i===0?rows.map((r,j)=>`<details><summary>${esc(r.label)} · ${money(r.n)}<br><span id="desc${j}"></span></summary><label>Paid by<select data-paid="${j}">${opts(people,r.payer)}</select></label>Exclude from this item${people.map((x,k)=>`<label><input type=checkbox data-row="${j}" value="${k}" ${r.skip.includes(k)?'checked':''}>${esc(x)}</label>`).join('')}</details>`).join(''):''}
 <output id=out></output>
 ${warning?`<p role=alert>${esc(warning)} Undo restores the previous plan.</p><label><input type=checkbox id=acceptLoss>Replace the previous plan</label>`:''}<button id=apply class=action>Apply plan</button>`
 $('review').onchange=e=>{
 let t=e.target,d=t.dataset
 if(t.id==='acceptLoss')return refresh()
 if(d.paid!=null)draft.rows[d.paid].payer=+t.value
 else{let r=draft.rows[d.row];r.skip=t.checked?[...r.skip,+t.value]:r.skip.filter(x=>x!==+t.value)}
 refresh()
 }
 $('back').onclick=()=>$('review').close()
 $('apply').onclick=function apply(){if($('apply').onclick!==apply||!$('review').open||$('apply').disabled)return
  $('review').close()
  if(base!==saved||canvas!==b){
   $('msg').textContent='Plan changed. Open a new preview.'
   return
  }
  if(commit(draft)){render();window.scrollTo(0,0)}
 }
 refresh();$('review').showModal();$('review').scrollTop=0
}
const money=n=>'Rs '+(n/100).toFixed(2)
const line=(x,y)=>`<div class="row line"><span>${esc(x)}</span><b>${esc(y)}</b></div>`
let engine
function summary(a){
 const {i,people:p,rows:r}=a
 const data=[
  ()=>r.flatMap(x=>[x.n,x.payer,...p.map((_,k)=>Number(x.skip.includes(k)))]),
  ()=>r.map(x=>x.n),()=>[],()=>r.map((_,j)=>Number(a.done.includes(j))),()=>a.votes
 ][i]()
 const length=i>=3?r.length:p.length
 const bytes=(length+data.length)*8
 const ptr=engine.blood_alloc(bytes,16)>>>0
 if(!ptr)throw Error('Allocation failed')
 try{
  const output=ptr+data.length*8
  new BigInt64Array(engine.memory.buffer,ptr,data.length).set(data.map(BigInt))
  const total=Number(engine.evaluate(BigInt(i),BigInt(p.length),BigInt(r.length),ptr,data.length,output,length))
  if(total<0)throw Error('Invalid plan')
  const values=Array.from(new BigInt64Array(engine.memory.buffer,output,length),Number)
  if(i===0)return line('Total',money(total))+p.map((x,k)=>line(x,values[k]?(values[k]>0?'Gets ':'Owes ')+money(Math.abs(values[k])):'Settled')).join('')
  if(i===3)return line('Completed',total+' / '+r.length)+r.map((x,j)=>line(x.label,p[values[j]])).join('')
  if(i===4)return r.map((x,j)=>line(x.label,values[j]+(values[j]===1?' vote':' votes'))).join('')
  const group=j=>p.filter((_,k)=>values[k]===j)
  return r.map((x,j)=>{
   const members=group(j)
   return line(x.label+(i===1?' · '+members.length+'/'+x.n:''),members.join(', ')||'Empty')
  }).join('')+(values.includes(-1)?line('Waiting',group(-1).join(', ')):'')
 }finally{engine.blood_free(ptr,bytes)}
}
function refresh(){
 let bad=false
 if(mode===0)draft.rows.forEach((r,j)=>{
 $('desc'+j).textContent=draft.people[r.payer]+' paid · '+(r.skip.length?'Excludes '+r.skip.map(k=>draft.people[k]).join(', '):'Everyone shares')
 if(r.skip.length===draft.people.length)bad=true
 })
 $('apply').disabled=bad||$('acceptLoss')?.checked===false
 $('out').innerHTML=bad?'Include at least one person for each expense.':summary(draft)
}
function commit(a){b.history.push(b.active);if(b.history.length>30)b.history.shift();b.active=a;return save('Saved locally · Undo available')}
function show(){
 let a=b.active
 $('result').innerHTML=`<h2>${names[a.i]}</h2><p id=stale ${JSON.stringify(a.source)===JSON.stringify([b.title,b.people,b.items])?'hidden':''}>Lists changed. Review to update this plan. Matching entries keep their choices. Undo restores the prior plan.</p><div id=totals>${summary(a)}</div>`+
 (a.i===3?a.rows.map((r,j)=>`<label><input type=checkbox data-j="${j}" ${a.done.includes(j)?'checked':''}>${esc(r.label)}</label>`).join(''):a.i===4?a.people.map((x,j)=>`<label>${esc(x)}<select data-j="${j}"><option value="-1">No vote</option>${opts(a.rows.map(r=>r.label),a.votes[j])}</select></label>`).join(''):'')
 $('result').onchange=function change(e){
 if($('result')?.onchange!==change)return
 let t=e.target,j=+t.dataset.j,c=structuredClone(b.active)
 if(c.i===4)c.votes[j]=+t.value
 else c.done=t.checked?[...c.done,j]:c.done.filter(x=>x!==j)
 if(commit(c))$('totals').innerHTML=summary(c)
 }
}
const session=WebAssembly.instantiateStreaming(fetch('plans.wasm'),{}).then(({instance})=>{
 engine=instance.exports
 engine.__wasm_call_ctors?.()
 if(!globalThis.navigator?.locks){startEditor();return}
 $('boards').disabled=true
 return navigator.locks.request(key,{ifAvailable:true},lock=>{
  if(!lock){
   $('msg').textContent='Bloom is open in another tab. Close it and reload here to edit.'
   return
  }
  if(!startEditor())return
  return new Promise(resolve=>window.addEventListener('pagehide',()=>resolve(),{once:true}))
 })
}).catch(()=>{$('msg').textContent='Cannot start Bloom. Check the Blood WebAssembly build and browser console.'})
window.addEventListener?.('pageshow',event=>{if(event.persisted)window.location.reload()})
