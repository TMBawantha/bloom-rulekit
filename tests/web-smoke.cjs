// Run from the repository root after building web/plans.wasm.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const bytes = fs.readFileSync('web/plans.wasm')
const source = fs.readFileSync('web/app.js', 'utf8')
const storage = new Map()
const elements = {}
function load() {
  for (const id of Object.keys(elements)) delete elements[id]
  const context = vm.createContext({
    document: {querySelectorAll:()=>[], getElementById(id) {
      if (id === 'acceptLoss') return null
      return elements[id] ??= {
        showModal(){this.open = true}, close(){this.open = false}
      }
    }},
    localStorage: {getItem:k=>storage.get(k), setItem:(k,v)=>storage.set(k,v)},
    window: {scrollTo(){}}, structuredClone,
    fetch:()=>new Response(bytes, {headers:{'Content-Type':'application/wasm'}}),
    WebAssembly
  })
  return code=>vm.runInContext(code,context)
}
async function run(){
  let js = load()
  await js(source)
  assert.ok(js('engine?.evaluate'))
  const expected = ['Gets Rs 2655.00','Van · 3/3','Nila, Mal, Asha','0 / 3','0 votes']
  for (const [i, value] of expected.entries()){
    js(`b = db.list[0] = {...blank(),sample:true,people:'Nila,Ravi,Mal,Dev,Asha',items:samples[${i}][1]}; openReview(${i})`)
    assert.ok(elements.out.innerHTML.includes(value), elements.out.innerHTML)
    elements.apply.onclick()
  }
  elements.result.onchange({target:{dataset:{j:'0'},value:'1'}})
  js("b.people+=',Sam'; b.items='Beach\\nPark\\nCafé'; openReview(4)")
  elements.apply.onclick()
  js = load()
  await js(source)
  assert.deepEqual(Array.from(js('b.active.votes')), [0,-1,-1,-1,-1,-1])
  assert.match(elements.result.innerHTML,/Beach<\/span><b>1 vote</)
  console.log('Five Wasm plans and vote persistence passed')
}
run().catch(error=>{ console.error(error); process.exitCode=1 })
