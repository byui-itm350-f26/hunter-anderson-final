const express = require('express')
const path = require('node:path')
const { createStore } = require('./src/tasks')
const { summarize } = require('./public/model')
const demo = require('./src/demo')

function createApp(store = createStore(demo)) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '32kb' }))
  app.use('/vendor/vue', express.static(path.join(__dirname, 'node_modules/vue/dist')))
  app.use(express.static(path.join(__dirname, 'public')))
  app.get('/health', (_, res) => res.json({ status: 'ok' }))
  app.get('/api/tasks', (_, res) => res.json(store.list()))
  app.get('/api/stats', (_, res) => res.json(summarize(store.list())))
  app.get('/api/workspace', (_, res) => res.json({ tasks: store.list(), activity: store.activity() }))
  app.post('/api/reset', (_, res) => {
    store.reset()
    res.sendStatus(204)
  })
  const missing = res => res.status(404).json({ error: 'Task not found' })
  app.post('/api/tasks', (req, res) => {
    try { res.status(201).json(store.add(req.body)) }
    catch (error) { res.status(400).json({ error: error.message }) }
  })
  app.patch('/api/tasks/:id', (req, res) => {
    try {
      const task = store.update(req.params.id, req.body)
      return task ? res.json(task) : missing(res)
    } catch (error) { res.status(400).json({ error: error.message }) }
  })
  app.delete('/api/tasks/:id', (req, res) =>
    store.remove(req.params.id) ? res.sendStatus(204) : missing(res))
  app.use((err, req, res, next) => res.status(err.status || 500)
    .json({ error: err.status === 400 ? 'Invalid JSON' : 'Request failed' }))
  return app
}
if (require.main === module) createApp().listen(process.env.PORT || 8080, '0.0.0.0', () => console.log('Forge is listening'))
module.exports = { createApp }
