const { test } = require('node:test')
const assert = require('node:assert/strict')
const { createStore } = require('../src/tasks')
const { statuses, summarize, score } = require('../public/model')

test('creation trims text, assigns defaults and rejects invalid fields', () => {
  const store = createStore()
  for (const fields of [{title:' '},{title:'x'.repeat(121)},{priority:'Major'},
    {status:'Closed'},{dueDate:'2026-02-29'},{label:''},{description:4}]) {
    assert.throws(() => store.add({title:'Test',...fields}))
  }
  const task = store.add({title:' Example '})
  assert.equal(task.title,'Example')
  assert.equal(task.id,'FRG-001')
  assert.equal(task.priority,'Medium')
  assert.ok(Date.parse(task.createdAt))
})

test('edits are atomic, preserve identity and support all transitions', () => {
  const store = createStore()
  const task = store.add({title:'Test'})
  assert.throws(()=>store.update(task.id,{title:'Oops',priority:'Bad'}))
  assert.deepEqual(store.list(),[task])
  for (const status of [...statuses,'Backlog']) {
    const next = store.update(task.id,{status,title:'Edited',id:'fake'})
    assert.equal(next.status,status)
    assert.equal(next.title,'Edited')
    assert.equal(next.id,task.id)
    assert.equal(next.createdAt,task.createdAt)
  }
  assert.ok(store.remove(task.id))
  assert.equal(store.remove(task.id),false)
  assert.deepEqual(store.list(),[])
  assert.notEqual(store.add({title:'New'}).id,task.id)
})

test('dashboard excludes finished tasks and today from overdue',()=>{
  assert.equal(summarize([]).percent,0)
  const tasks = ['Done','In Progress','Backlog'].map((status,i)=>({
    status,priority:'Low',dueDate:i===2?'2026-01-02':'2026-01-01'
  }))
  const stats = summarize(tasks,'2026-01-02')
  assert.deepEqual([stats.total,stats.completed,stats.inProgress,stats.overdue,stats.percent],[3,1,1,1,33])
  assert.equal(stats.priority.Low,3)
  assert.equal(stats.status.Backlog,1)
})

test('RICE uses percentage confidence, supports removal and rejects invalid estimates',()=>{
  const rice = {reach:100,impact:2,confidence:75,effort:3}
  assert.equal(score(rice),50)
  for (const invalid of [{reach:1.2},{impact:-2},{confidence:101},{confidence:0},
    {effort:0},{effort:Infinity},{impact:'1'},{reach:NaN}]) {
    assert.throws(()=>score({...rice,...invalid}))
  }
  const store = createStore()
  const task = store.add({title:'Test',rice})
  task.rice.effort=4
  assert.equal(store.list()[0].rice.effort,3)
  assert.equal(store.update(task.id,{rice:null}).riceScore,null)
})
