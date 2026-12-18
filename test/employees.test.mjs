// Offline tests for client.employees and client.memory (WS-G2): HTTP method,
// path, query, body, and the Idempotency-Key rule (giveTask always keyed;
// reads and free writes never). Runs against the BUILT package.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GenFireClient } from '../dist/index.js';

const API = 'https://api.example.test/v1';

function stubbed(reply = () => ({ ok: true })) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const call = { url: String(url), method: init.method, headers: { ...(init.headers ?? {}) }, body: init.body === undefined ? undefined : JSON.parse(init.body) };
    calls.push(call);
    return new Response(JSON.stringify(reply(call)), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  return { client: new GenFireClient({ apiKey: 'gfa_test', baseUrl: `${API}/`, fetch }), calls };
}

test('employees: list, templates, get, create, update, report hit their routes and never send a key', async () => {
  const { client, calls } = stubbed();
  await client.employees.list();
  await client.employees.templates();
  await client.employees.get('emp_1');
  await client.employees.create({ template: 'ugc-ads', monthly_budget: 500 });
  await client.employees.update('emp_1', { weekly_report: { enabled: true } });
  await client.employees.report('emp_1', { period: 'month' });
  await client.employees.getTaskRun('task_1', 'trun_1');
  assert.deepEqual(calls.map((c) => `${c.method} ${c.url.replace(API, '')}`), [
    'GET /employees',
    'GET /employees/templates',
    'GET /employees/emp_1',
    'POST /employees',
    'PATCH /employees/emp_1',
    'GET /employees/emp_1/report?period=month',
    'GET /tasks/task_1/runs/trun_1',
  ]);
  assert.deepEqual(calls[3].body, { template: 'ugc-ads', monthly_budget: 500 });
  for (const c of calls) assert.equal(c.headers['Idempotency-Key'], undefined, `${c.method} ${c.url}`);
});

test('employees.giveTask always sends an Idempotency-Key, and yours when given', async () => {
  const { client, calls } = stubbed();
  await client.employees.giveTask('emp_1', { prompt: 'One UGC draft' });
  await client.employees.giveTask('emp_1', { prompt: 'One UGC draft' }, { idempotencyKey: 'mine_1' });
  assert.equal(calls[0].url, `${API}/employees/emp_1/tasks`);
  assert.match(calls[0].headers['Idempotency-Key'], /^sdk_emptask_/);
  assert.equal(calls[1].headers['Idempotency-Key'], 'mine_1');
  assert.deepEqual(calls[1].body, { prompt: 'One UGC draft' });
});

test('memory: list, save, forget, preferences', async () => {
  const { client, calls } = stubbed();
  await client.memory.list({ employee_id: 'emp_1', q: 'brand' });
  await client.memory.save({ text: 'Our brand color is #FF5A1F', kind: 'brand' });
  await client.memory.forget('mem_1');
  await client.memory.getPreferences();
  await client.memory.updatePreferences({ quality: 'draft', default_project_id: null });
  assert.deepEqual(calls.map((c) => `${c.method} ${c.url.replace(API, '')}`), [
    'GET /memory?employee_id=emp_1&q=brand',
    'POST /memory',
    'DELETE /memory/mem_1',
    'GET /preferences',
    'PATCH /preferences',
  ]);
  assert.deepEqual(calls[4].body, { quality: 'draft', default_project_id: null }, 'null clears');
});
