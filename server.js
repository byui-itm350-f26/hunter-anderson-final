const express = require('express');
const path = require('node:path');
const { createStore, createGoal, summarize } = require('./src/goals');
const examples = [ ['Run three miles', 'Fitness'], ['Ship a portfolio project', 'Career'], ['Read 20 pages', 'Personal'], ['Review cloud architecture', 'Education'] ].map(([title, category], i) => ({...createGoal({title, category}), completed: i === 2}));
function createApp(store = createStore(examples)) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit:'16kb'}));
  app.use('/vendor/vue', express.static(path.join(__dirname,'node_modules/vue/dist')));
  app.use('/vendor/bootstrap', express.static(path.join(__dirname,'node_modules/bootstrap/dist/css')));
  app.use(express.static(path.join(__dirname,'public')));
  app.get('/health', (_,res) => res.json({status:'ok'}));
  app.get('/api/goals', (_,res) => res.json(store.list()));
  app.get('/api/stats', (_,res) => res.json(summarize(store.list())));
  app.post('/api/goals', (req,res) => {try {res.status(201).json(store.add(req.body));} catch(e) {res.status(400).json({error:e.message});}});
  app.patch('/api/goals/:id/toggle', (req,res) => {const goal=store.toggle(req.params.id); return goal ? res.json(goal) : res.status(404).json({error:'Goal not found'});});
  app.delete('/api/goals/:id', (req,res) => store.remove(req.params.id) ? res.sendStatus(204) : res.status(404).json({error:'Goal not found'}));
  app.use((err,req,res,next) => res.status(err.status || 500).json({error:err.status === 400 ? 'Invalid JSON' : 'Request failed'}));
  return app;
}
if (require.main === module) createApp().listen(process.env.PORT || 8080,'0.0.0.0',()=>console.log('Signal is listening'));
module.exports = {createApp};
