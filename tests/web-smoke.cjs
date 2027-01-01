// Run from the repository root after building web/plans.wasm.
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const bytes = fs.readFileSync('web/plans.wasm')
const source = fs.readFileSync('web/app.js', 'utf8')
const storage = new Map()
const elements = {}
function load(elements) {
  for (const id of Object.keys(elements)) delete elements[id]
  const context = vm.createContext({
    document: {querySelectorAll:()=>[], getElementById(id) {
      if (id === 'acceptLoss') return elements.acceptLoss ?? null
      if (id === 'review') return elements.review ??= {
        set innerHTML(html){
          this.html = html
          elements.acceptLoss = html.includes('id=acceptLoss') ? {id:'acceptLoss',checked:false} : null
        },
        get innerHTML(){ return this.html },
        showModal(){this.open = true}, close(){this.open = false}
      }
      return elements[id] ??= {
        showModal(){this.open = true}, close(){this.open = false}
      }
    }},
    localStorage: {getItem:k=>storage.get(k)??null, setItem:(k,v)=>storage.set(k,v)},
    window: {scrollTo(){}}, structuredClone,
    fetch:()=>new Response(bytes, {headers:{'Content-Type':'application/wasm'}}),
    WebAssembly
  })
  return code=>vm.runInContext(code,context)
}
async function run(){
  let js = load(elements)
  js(source)
  await js('session')
  assert.ok(js('engine?.evaluate'))
  elements.error = {scrollIntoView(){}}
  const initialSave = js('saved')
  js("b.people='Nila,Ravi'; b.items='Van 3\\nVan 5'; openReview(1)")
  assert.match(elements.error.textContent, /distinct name/)
  assert.ok(!elements.review?.open)
  assert.equal(js('saved'), initialSave)
  const expected = ['Gets Rs 2655.00','Van · 3/3','Nila, Mal, Asha','0 / 3','0 votes']
  for (const [i, value] of expected.entries()){
    js(`b = db.list[0] = {...blank(),sample:true,people:'Nila,Ravi,Mal,Dev,Asha',items:samples[${i}][1]}; openReview(${i})`)
    assert.ok(elements.out.innerHTML.includes(value), elements.out.innerHTML)
    if (i === 0) {
      const staleApply = elements.apply.onclick
      const before = js('saved')
      elements.back.onclick()
      js('openReview(0)')
      staleApply()
      assert.equal(elements.review.open, true)
      assert.equal(js('saved'), before)
    }
    elements.apply.onclick()
    assert.equal(js('b.active.i'), i)
  }
  elements.result.onchange({target:{dataset:{j:'0'},value:'1'}})
  js("b.people+=',Sam'; b.items='Beach\\nPark\\nCafé'; openReview(4)")
  elements.apply.onclick()
  js = load(elements)
  js(source)
  await js('session')
  assert.deepEqual(Array.from(js('b.active.votes')), [0,-1,-1,-1,-1,-1])
  assert.match(elements.result.innerHTML,/Beach<\/span><b>1 vote</)
  // A second tab votes after preview but before Apply, without a storage event.
  js('openReview(4)')
  assert.equal(elements.apply.disabled, false)
  const otherElements = {}
  const other = load(otherElements)
  other(source)
  await other('session')
  otherElements.result.onchange({target:{dataset:{j:'0'},value:'2'}})
  const competingSave = other('saved')
  assert.equal(other('b.active.votes[0]'), 2)
  elements.apply.onclick()
  assert.equal(elements.review.open, false)
  assert.match(elements.msg.textContent, /Another tab/)
  assert.equal(storage.get(js('key')), competingSave)
  assert.equal(js('JSON.stringify(db)'), competingSave)
  // Undo the competing vote before testing the earlier option reorder.
  elements.undo.onclick()
  assert.equal(js("b.active.votes[0]"), 0)
  const staleVote = elements.result.onchange
  const oldUndo = elements.undo.onclick
  const latest = JSON.parse(js('saved'))
  latest.revision++
  latest.list[0].title = 'Updated elsewhere'
  storage.set(js('key'), JSON.stringify(latest))
  oldUndo()
  staleVote({target:{dataset:{j:'0'},value:'1'}})
  assert.equal(storage.get(js('key')), JSON.stringify(latest))
  assert.equal(js('b.title'), 'Updated elsewhere')
  assert.equal(js('JSON.stringify(db)'), JSON.stringify(latest))
  oldUndo()
  assert.equal(js('JSON.stringify(db)'), JSON.stringify(latest))
  elements.undo.onclick()
  assert.equal(js('db.revision'), latest.revision + 1)
  assert.equal(js('b.active.votes[0]'), 1)
  assert.equal(js('b.title'), 'Updated elsewhere')
  assert.equal(js('saved'), storage.get(js('key')))
  // Removing the selected option requires consent for this preview alone.
  const previous = js('JSON.stringify(b.active)')
  js("b.items='Garden\\nMuseum'; save(); openReview(4)")
  const beforeLoss = js('saved')
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.equal(elements.acceptLoss.checked, false)
    assert.equal(elements.apply.disabled, true)
    elements.apply.onclick()
    assert.equal(elements.review.open, true)
    assert.equal(storage.get(js('key')), beforeLoss)
    elements.acceptLoss.checked = true
    elements.review.onchange({target:elements.acceptLoss})
    assert.equal(elements.apply.disabled, false)
    if (attempt === 0) {
      elements.back.onclick()
      js('openReview(4)')
    }
  }
  function rejectWrite(action) {
    const snapshot = storage.get(js('key'))
    assert.equal(js('JSON.stringify(db)'), snapshot)
    const local = js('localStorage')
    const write = local.setItem
    local.setItem = () => { throw Error('Storage full') }
    try { action() } finally { local.setItem = write }
    assert.match(elements.msg.textContent, /Could not save/)
    assert.equal(js('JSON.stringify(db)'), snapshot)
    assert.equal(js('saved'), snapshot)
    assert.equal(storage.get(js('key')), snapshot)
  }
  const depth = js('b.history.length')
  rejectWrite(elements.apply.onclick)
  assert.equal(elements.review.open, false)
  js('openReview(4)')
  elements.acceptLoss.checked = true
  elements.review.onchange({target:elements.acceptLoss})
  elements.apply.onclick()
  assert.equal(js('b.active.votes[0]'), -1)
  assert.equal(js('b.history.length'), depth + 1)
  rejectWrite(elements.undo.onclick)
  elements.undo.onclick()
  assert.equal(js('b.history.length'), depth)
  js = load(elements)
  js(source)
  await js('session')
  assert.equal(js('JSON.stringify(b.active)'), previous)
  const key = js('key')
  const good = storage.get(key)
  const broken = JSON.parse(good)
  broken.list[broken.index].history.push({i: 4, people: [], rows: null})
  const failures = [JSON.stringify(broken), '{', '{"index":2,"list":[]}']
  const expense = {i:0, people:['A'], rows:[{label:'Tea', n:100, payer:0, skip:[]}]}
  const valid = {...expense, source:['', ' A ', '\n Tea  1.00 \n']}
  assert.equal(js(`validSnapshot(${JSON.stringify(valid)})`), true)
  for (const input of [undefined, null, 'Tea 1', ['', 'A'], ['', 'A', 1],
    ['', 'B', 'Tea 1'], ['', 'A', ''], ['', 'A', 'Tea 1\nRice 2'],
    ['', 'A', 'Rice 1'], ['', 'A', 'Tea 2'], ['', 'A', 'Tea 1.000']]) {
    for (const history of [false, true]) {
      const data = JSON.parse(good)
      const plan = data.list[data.index]
      const snapshot = {...expense, source:input}
      if (history) plan.history.push(snapshot)
      else plan.active = snapshot
      failures.push(JSON.stringify(data))
    }
  }
  for (const invalid of failures) {
    storage.set(key, invalid)
    assert.equal(js('save()'), false)
    assert.equal(js('saved'), good)
    assert.equal(js('JSON.stringify(db)'), good)
    assert.equal(storage.get(key), invalid)
    const blocked = {}
    const start = load(blocked)
    start(source)
    await start('session')
    assert.match(blocked.msg.textContent, /Cannot read/)
    assert.equal(blocked.boards.disabled, true)
    assert.equal(storage.get(key), invalid)
  }
  storage.set(key, good)
  assert.equal(js('save()'), true)
  console.log('Five Wasm plans, vote persistence, replacement consent and stale Apply and Undo passed')
}
run().catch(error=>{ console.error(error); process.exitCode=1 })
