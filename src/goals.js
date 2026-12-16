const { randomUUID } = require('node:crypto');
const categories = ['Fitness', 'Career', 'Education', 'Personal'];
function createGoal(input) {
  if (!input || typeof input.title !== 'string' || !input.title.trim() || input.title.trim().length > 100 || !categories.includes(input.category)) throw new Error('Enter a title (1–100 characters) and a valid category.');
  return { id: randomUUID(), title: input.title.trim(), category: input.category, completed: false };
}
function summarize(goals) {
  const completed = goals.filter(g => g.completed).length;
  return { total: goals.length, completed, active: goals.length - completed, percent: goals.length ? Math.round(completed / goals.length * 100) : 0 };
}
function createStore(seed = []) {
  const goals = seed.map(g => ({...g}));
  return { list: () => goals.map(g => ({...g})), add(input) { const goal = createGoal(input); goals.push(goal); return {...goal}; }, toggle(id) { const goal = goals.find(g => g.id === id); if (!goal) return null; goal.completed = !goal.completed; return {...goal}; }, remove(id) { const index = goals.findIndex(g => g.id === id); if (index < 0) return false; goals.splice(index, 1); return true; } };
}
module.exports = { createGoal, summarize, createStore, categories };
