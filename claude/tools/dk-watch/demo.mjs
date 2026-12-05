#!/usr/bin/env node
// dk-watch demo: plays one made-up dk-agents run into a running dk-watch server, so the battle view
// can be seen (or recorded) without a live Claude Code session. Sends the same summary shape that
// hooks/h8-watch.mjs sends. Dependency-free Node (>= 20).
// Usage: node demo.mjs [--url http://127.0.0.1:4777/events] [--speed 1]
const arg = (name, dflt) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : dflt; };
const URL_ = arg('--url', process.env.DK_WATCH_URL ?? 'http://127.0.0.1:4777/events');
const SPEED = Number(arg('--speed', '1')) || 1;
const S = `demo-${Date.now().toString(36)}`, cwd = 'reports-app';
const lead = { session: S, cwd };
const sub = (id, type) => ({ session: S, cwd, agentId: id, agentType: type });
const A = { mgr: sub('a-mgr', 'dk-manager'), i1: sub('a-imp1', 'dk-implementer'), i2: sub('a-imp2', 'dk-implementer'),
  tst: sub('a-tst', 'dk-tester'), rev: sub('a-rev', 'dk-reviewer'), aud: sub('a-aud', 'dk-auditor') };
const tool = (who, name, detail, ok = true) => [[0, { ...who, event: 'PreToolUse', tool: name, detail }], [700, { ...who, event: 'PostToolUse', tool: name, detail, ok }]];
const TASKS = ['CSV export endpoint', 'Download button on reports', 'Tests for CSV escaping', 'Docs for the export'];
const script = [
  [0, { ...lead, event: 'SessionStart' }],
  [800, { ...lead, event: 'UserPromptSubmit' }],
  ...tool(lead, 'Read', 'README.md'),
  [600, { ...lead, event: 'PreToolUse', tool: 'Agent', detail: 'Plan the CSV export' }],
  [300, { ...A.mgr, event: 'SubagentStart' }],
  ...tool(A.mgr, 'Read', 'reports.ts'),
  ...TASKS.map((t) => [250, { ...lead, event: 'TaskCreated', task: t }]),
  [500, { ...A.mgr, event: 'SubagentStop' }],
  [400, { ...lead, event: 'Stop' }],
  [300, { ...A.i1, event: 'SubagentStart' }], [200, { ...A.i2, event: 'SubagentStart' }],
  ...tool(A.i1, 'Edit', 'export-csv.ts'), ...tool(A.i2, 'Write', 'ExportButton.tsx'),
  ...tool(A.i1, 'Bash', 'npm test', false),
  ...tool(A.i1, 'Edit', 'export-csv.ts'), ...tool(A.i1, 'Bash', 'npm test'),
  [300, { ...lead, event: 'TaskCompleted', task: TASKS[0] }],
  ...tool(A.i2, 'Edit', 'ReportsPage.tsx'),
  [300, { ...lead, event: 'TaskCompleted', task: TASKS[1] }],
  [300, { ...A.i1, event: 'SubagentStop' }], [200, { ...A.i2, event: 'SubagentStop' }],
  [300, { ...A.tst, event: 'SubagentStart' }],
  ...tool(A.tst, 'Write', 'export-csv.test.ts'), ...tool(A.tst, 'Bash', 'vitest run'),
  [300, { ...lead, event: 'TaskCompleted', task: TASKS[2] }],
  [300, { ...A.rev, event: 'SubagentStart' }], [200, { ...A.aud, event: 'SubagentStart' }],
  ...tool(A.rev, 'Grep', 'process.env'),
  [400, { ...A.aud, event: 'Notification', kind: 'permission_prompt', message: 'Claude needs your permission to use WebFetch' }],
  [2500, { ...A.aud, event: 'PreToolUse', tool: 'WebFetch', detail: 'licence check' }], [600, { ...A.aud, event: 'PostToolUse', tool: 'WebFetch', ok: true }],
  [300, { ...A.tst, event: 'SubagentStop' }],
  ...tool(A.rev, 'Edit', 'README.md'),
  [300, { ...lead, event: 'TaskCompleted', task: TASKS[3] }],
  [300, { ...A.rev, event: 'SubagentStop' }], [200, { ...A.aud, event: 'SubagentStop' }],
  [600, { ...lead, event: 'Stop' }],
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms / SPEED));
for (const [wait, ev] of script) {
  await sleep(wait);
  const res = await fetch(URL_, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(ev) }).catch(() => null);
  if (!res || !res.ok) { console.error(`dk-watch is not reachable at ${URL_}. Start it with: dk-watch`); process.exit(1); }
}
console.log('demo finished');
