const { test } = require('node:test')
const assert = require('node:assert/strict')
const { once } = require('node:events')
const { createApp } = require('../server')

test('health, Vue assets, shared tasks, stats, activity and demo reset',async t=>{
  const server = createApp().listen(0,'127.0.0.1')
  t.after(()=>new Promise(resolve=>server.close(resolve)))
  await once(server,'listening')
  const base = 'http://127.0.0.1:'+server.address().port
  async function request(path,method='GET',body,status=200){
    const res = await fetch(base+path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    assert.equal(res.status,status,path)
    if(status!==204)return res.json()
  }
  assert.deepEqual(await request('/health'),{status:'ok'})
  assert.match(await (await fetch(base)).text(),/Forge/)
  for(const path of ['/app.js','/model.js','/vendor/vue/vue.global.prod.js','/style.css']){
    assert.equal((await fetch(base+path)).status,200)
  }
  const path = '/api/tasks'
  const seed = await request(path)
  assert.ok(seed.length)
  await request(path,'POST',{title:''},400)
  const task = await request(path,'POST',{title:'Release',priority:'Urgent'},201)
  const url = path+'/'+task.id
  await request(url,'PATCH',{priority:'Wrong'},400)
  await request(url,'PATCH',{rice:{reach:1,impact:1,confidence:50,effort:0}},400)
  const edit = await request(url,'PATCH',{title:'Launch',status:'Done',rice:{reach:10,impact:2,confidence:50,effort:2}})
  assert.equal(edit.riceScore,5)
  assert.equal(edit.title,'Launch')
  assert.equal((await request('/api/stats')).completed,seed.filter(x=>x.status==='Done').length+1)
  await request(url,'DELETE',undefined,204)
  await request(url,'DELETE',undefined,404)
  await request(url,'PATCH',{title:'Missing'},404)
  assert.equal((await request('/api/workspace')).activity.length,3)
  await request('/api/tasks/'+seed[0].id,'DELETE',undefined,204)
  await request('/api/reset','POST',undefined,204)
  const workspace = await request('/api/workspace')
  assert.deepEqual(workspace.activity,[])
  assert.deepEqual(workspace.tasks.map(x=>x.title),seed.map(x=>x.title))
})
