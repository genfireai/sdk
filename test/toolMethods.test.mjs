// Offline tests for the voice-cloning, image-tool, virality, credit-ledger,
// feedback and project-edit methods: HTTP method, path, query, body and the
// Idempotency-Key rule (billed submits always keyed; estimates and free calls
// never). Runs against the BUILT package: `npm test` builds first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GenFireApiError, GenFireClient } from '../dist/index.js';

const API = 'https://api.example.test/v1';

function stubbed(reply = () => ({ id: 'run_1', object: 'run', status: 'queued' })) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    const call = {
      url: String(url),
      method: init.method,
      headers: { ...(init.headers ?? {}) },
      body: init.body === undefined ? undefined : JSON.parse(init.body),
    };
    calls.push(call);
    return new Response(JSON.stringify(reply(call)), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  return { client: new GenFireClient({ apiKey: 'gfa_test', baseUrl: `${API}/`, fetch }), calls };
}

const IMG = 'https://cdn.example.test/cat.png';
const VIDEO = 'https://cdn.example.test/short.mp4';

const BILLED = [
  ['createVoice', '/audio/voices', { audio_url: 'https://cdn.example.test/a.wav', name: 'Narrator', reference_text: 'Hi.', rights_confirmed: true }],
  ['expandImage', '/images/expand', { image_url: IMG, aspect_ratio: '16:9', padding: { left: 0.25 }, anchor: 'left', zoom_out: 2, prompt: 'a beach' }],
  ['createCharacterSheet', '/images/character-sheets', { image_urls: [IMG], description: 'A fox detective', quality: 'high', project_id: 'col_1' }],
  ['createCameraAngles', '/images/camera-angles', { image_url: IMG, angles: ['low angle', 'top down'] }],
  ['predictVirality', '/videos/virality', { video_url: VIDEO, platform: 'tiktok', goal: 'installs', mode: 'deep' }],
];

const ESTIMATES = [
  ['estimateVoice', '/audio/voices/estimate-cost', { audio_url: 'https://cdn.example.test/a.wav' }],
  ['estimateExpandImage', '/images/expand/estimate-cost', { image_url: IMG, aspect_ratio: '16:9' }],
  ['estimateCharacterSheet', '/images/character-sheets/estimate-cost', { description: 'A robot', quality: 'low' }],
  ['estimateCameraAngles', '/images/camera-angles/estimate-cost', { image_url: IMG, count: 3 }],
  ['estimateVirality', '/videos/virality/estimate-cost', { duration_seconds: 31, mode: 'glance' }],
];

test('billed tool submits POST their route with the body as given and always carry an Idempotency-Key', async () => {
  for (const [method, path, body] of BILLED) {
    const { client, calls } = stubbed();
    await client[method]({ ...body, team_id: 'team_1', quote_token: 'qt_1' });
    await client[method](body);
    assert.equal(calls[0].method, 'POST', method);
    assert.equal(calls[0].url, `${API}${path}`, method);
    assert.deepEqual(calls[0].body, { ...body, team_id: 'team_1', quote_token: 'qt_1' }, method);
    const [first, second] = calls.map((c) => c.headers['Idempotency-Key']);
    assert.ok(first && second && first !== second, `${method}: a fresh key per call`);
  }
});

test('createVoice turns the rights question into an error instead of returning it as a run', async () => {
  const question = { object: 'voice_clone', status: 'confirmation_required', reason: 'voice_rights', ask_user: 'Is this your own voice?' };
  const { client, calls } = stubbed(() => question);
  await assert.rejects(
    () => client.createVoice({ audio_url: 'https://cdn.example.test/a.wav' }),
    (err) => err instanceof GenFireApiError && err.code === 'confirmation_required' && err.payload.ask_user === question.ask_user,
  );
  assert.equal(calls.length, 1);
});

test('a caller\'s idempotencyKey is sent as is; a caller-set Idempotency-Key header is left alone', async () => {
  const { client, calls } = stubbed();
  await client.expandImage({ image_url: IMG }, { idempotencyKey: 'retry-me' });
  await client.predictVirality({ video_url: VIDEO }, { headers: { 'idempotency-key': 'from-header' } });
  assert.equal(calls[0].headers['Idempotency-Key'], 'retry-me');
  assert.equal(calls[1].headers['idempotency-key'], 'from-header');
  assert.ok(!('Idempotency-Key' in calls[1].headers));
});

test('estimates POST …/estimate-cost with the same body and no Idempotency-Key', async () => {
  for (const [method, path, body] of ESTIMATES) {
    const { client, calls } = stubbed(() => ({ object: 'cost_estimate', capability: 'x', credits: 12, quote_token: 'qt_1' }));
    const estimate = await client[method](body);
    assert.equal(estimate.quote_token, 'qt_1', method);
    assert.equal(calls[0].method, 'POST', method);
    assert.equal(calls[0].url, `${API}${path}`, method);
    assert.deepEqual(calls[0].body, body, method);
    assert.ok(!('Idempotency-Key' in calls[0].headers), method);
  }
});

test('listTransactions GETs /credits/transactions with only the params given', async () => {
  const { client, calls } = stubbed(() => ({ object: 'list', data: [], has_more: false, next_cursor: null }));
  await client.listTransactions();
  await client.listTransactions({ limit: 5, cursor: 'cur_1', team_id: 'team_1' });
  assert.deepEqual(calls.map((c) => [c.method, c.url]), [
    ['GET', `${API}/credits/transactions`],
    ['GET', `${API}/credits/transactions?limit=5&cursor=cur_1&team_id=team_1`],
  ]);
});

test('sendFeedback and reportCapabilityGap POST their bodies, unkeyed', async () => {
  const { client, calls } = stubbed(() => ({ id: 'fb_1', object: 'feedback', status: 'open', created_at: 'x' }));
  const feedback = await client.sendFeedback({ message: 'Export does nothing', category: 'bug', run_id: 'run_1', source: 'my-app' });
  await client.reportCapabilityGap({ context: 'needed a 21:9 crop', tool: 'expandImage' });
  assert.equal(feedback.object, 'feedback');
  assert.deepEqual(calls.map((c) => [c.method, c.url]), [['POST', `${API}/feedback`], ['POST', `${API}/capability-gaps`]]);
  assert.deepEqual(calls[0].body, { message: 'Export does nothing', category: 'bug', run_id: 'run_1', source: 'my-app' });
  assert.deepEqual(calls[1].body, { context: 'needed a 21:9 crop', tool: 'expandImage' });
  for (const call of calls) assert.ok(!('Idempotency-Key' in call.headers));
});

test('updateProject PATCHes and deleteProject DELETEs one path segment', async () => {
  const { client, calls } = stubbed(() => ({ id: 'col/1', object: 'project', deleted: true }));
  await client.updateProject('col/1', { name: 'Spring', brief: 'Warm light', parent_id: null });
  await client.deleteProject('col_1');
  assert.deepEqual(calls.map((c) => [c.method, c.url]), [['PATCH', `${API}/projects/col%2F1`], ['DELETE', `${API}/projects/col_1`]]);
  assert.deepEqual(calls[0].body, { name: 'Spring', brief: 'Warm light', parent_id: null });
  assert.equal(calls[1].body, undefined);
});
