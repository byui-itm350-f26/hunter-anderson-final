const statuses = ['Backlog', 'To Do', 'In Progress', 'Done']
const priorities = ['Urgent', 'High', 'Medium', 'Low']

function score(rice) {
  if (rice === null) return null
  const { reach, impact, confidence, effort } = rice
  if (![reach, impact, confidence, effort].every(n => Number.isFinite(n) && n > 0)
      || confidence > 100 || !Number.isSafeInteger(reach)) {
    throw new Error('Use positive values, whole users and confidence up to 100%.')
  }
  const result = reach * impact * (confidence / 100) / effort
  if (!Number.isFinite(result)) throw new Error('Score exceeds supported range.')
  return result
}

function summarize(tasks, today = new Date().toISOString().slice(0,10)) {
  const count = (field, values) => Object.fromEntries(values.map(value =>
    [value, tasks.filter(t => t[field] === value).length]))
  const status = count('status', statuses)
  return {
    status, priority: count('priority', priorities),
    total: tasks.length, completed: status.Done, inProgress: status['In Progress'],
    overdue: tasks.filter(t => t.status !== 'Done' && t.dueDate && t.dueDate < today).length,
    percent: tasks.length ? Math.round(100 * status.Done / tasks.length) : 0
  }
}

if (typeof module !== 'undefined') module.exports = { statuses, priorities, score, summarize }
