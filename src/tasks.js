const { statuses, priorities, score } = require('../public/model')

function normalize(input) {
  const { title, description = '', label = 'Feature', assignee = '', dueDate = '',
    status = 'Backlog', priority = 'Medium', rice = null } = input
  function clean(value, max) {
    if (typeof value !== 'string' || value.length > max) throw new Error('Expected text up to ' + max + ' characters.')
    return value.trim()
  }
  if (!clean(title, 120) || !clean(label, 30)) throw new Error('Title and label are required.')
  if (!statuses.includes(status)) throw new Error('Invalid status.')
  if (!priorities.includes(priority)) throw new Error('Invalid priority.')
  if (dueDate !== '' && (typeof dueDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)
      || !Number.isFinite(Date.parse(dueDate)) || new Date(dueDate).toISOString().slice(0,10) !== dueDate)) {
    throw new Error('Invalid due date.')
  }
  const riceScore = score(rice)
  return { title: title.trim(), description: clean(description, 3000), label: label.trim(),
    assignee: clean(assignee, 50), dueDate, status, priority, riceScore,
    rice: rice && { reach: rice.reach, impact: rice.impact, confidence: rice.confidence, effort: rice.effort } }
}

function createStore(seed = []) {
  let sequence = 0
  const tasks = new Map()
  const activity = []
  function record(message) {
    activity.unshift({ message, at: new Date().toISOString() })
    activity.splice(20)
  }
  function add(input) {
    const fields = normalize(input)
    const id = 'FRG-' + String(++sequence).padStart(3, '0')
    const task = { ...fields, id, createdAt: new Date().toISOString() }
    tasks.set(id, task)
    record('Created ' + id + ' · ' + task.title)
    return structuredClone(task)
  }
  function reset() {
    tasks.clear()
    activity.length = 0
    sequence = 0
    seed.forEach(add)
    activity.length = 0
  }
  reset()
  return {
    add, reset,
    list: () => structuredClone([...tasks.values()]),
    activity: () => structuredClone(activity),
    update(id, changes) {
      const task = tasks.get(id)
      if (!task) return null
      if (!changes || Array.isArray(changes) || !Object.keys(changes).length) throw new Error('Expected task fields.')
      const next = normalize({ ...task, ...changes })
      const action = next.status === task.status ? 'Edited ' + id : 'Moved ' + id + ' to ' + next.status
      Object.assign(task, next)
      record(action + ' · ' + task.title)
      return structuredClone(task)
    },
    remove(id) {
      const task = tasks.get(id)
      if (!task) return false
      record('Deleted ' + id + ' · ' + task.title)
      return tasks.delete(id)
    }
  }
}
module.exports = { createStore }
