const { statuses, priorities } = require('../public/model')
const people = ['Maya Chen', 'Alex Morgan', 'Sam Rivera', 'Nina Patel', 'Theo Park']
const rows = [
  ['Build a template gallery', 'Feature', 2, 0, 34, 'Let teams start a workspace from a curated set of project templates.'],
  ['Explore command palette layouts', 'Design', 3, 3, 25, 'Prototype keyboard navigation and grouped results in Figma.'],
  ['Add Slack notifications', 'Feature', 1, 2, 42, 'Send mentions and weekly summaries to a selected channel.'],
  ['Optimize image uploads', 'Improvement', 2, 4, 18, 'Compress large cover images before uploading.'],
  ['Fix expired invite links', 'Bug', 0, 1, -2, 'Offer a fresh invite when a team member opens an expired link.'],
  ['Design empty states', 'Design', 2, 0, 6, 'Add guidance for new teams with no documents or collaborators.'],
  ['Export workspace as CSV', 'Feature', 1, 4, 12, 'Include owner, last edit and document path in each row.'],
  ['Review keyboard shortcuts', 'Improvement', 3, 2, 16, 'Resolve conflicts with common browser shortcuts.'],
  ['Redesign onboarding flow', 'Design', 1, 3, 2, 'Reduce setup to three steps and measure first document creation.'],
  ['Add real-time collaboration', 'Feature', 1, 2, 8, 'Show live cursors and presence in the document editor.'],
  ['Fix mobile sidebar overflow', 'Bug', 0, 1, -1, 'Keep navigation accessible on narrow displays with long team names.'],
  ['Speed up global search', 'Improvement', 2, 4, 4, 'Cache frequent searches and cancel stale queries.'],
  ['Launch dark mode', 'Design', 2, 0, -3, 'Respect the system theme and persist manual overrides.'],
  ['Resolve sync conflicts', 'Bug', 1, 2, -4, 'Preserve unsaved edits after reconnecting to a shared document.'],
  ['Create team workspaces', 'Feature', 1, 1, -6, 'Allow a user to create a team and invite collaborators.'],
  ['Improve editor performance', 'Improvement', 3, 4, -8, 'Reduce typing latency in long documents.']
]
module.exports = rows.map(([title, label, p, owner, days, description], i) => ({
  title, label, description, priority: priorities[p], assignee: people[owner],
  status: statuses[Math.floor(i / 4)],
  dueDate: new Date(Date.now() + days * 86400000).toISOString().slice(0,10),
  rice: i % 2 ? null : { reach: 400 + i * 75, impact: 3 - p, confidence: 80, effort: 2 + i % 5 }
}))
