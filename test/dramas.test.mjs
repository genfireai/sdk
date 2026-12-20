// Offline tests for the Drama Studio methods that carry the anime studio:
// HTTP method, path, query and body. Runs against the BUILT package: `npm test`
// builds first. Nothing reaches the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GenFireClient } from '../dist/index.js';

const API = 'https://api.example.test/v1';

function stubbed(reply = () => ({ object: 'drama', id: 'drm_1' })) {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method, body: init.body === undefined ? undefined : JSON.parse(init.body) });
    return new Response(JSON.stringify(reply()), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  return { client: new GenFireClient({ apiKey: 'gfa_test', baseUrl: `${API}/`, fetch }), calls };
}

test('createDrama sends studio, anime settings and cast seeds as given', async () => {
  const { client, calls } = stubbed();
  const input = {
    idea: 'two rivals meet on a rooftop in the rain', studio: 'anime', format: 'scene', episode_seconds: 30,
    anime: { style: 'heavy-ink-action', palette: 'storm-violet', tempo: 'fast', genre: 'fight', fps: 12 },
    cast: [{ name: 'Rin', description: 'tall, cropped grey coat', age: 27 }],
  };
  await client.createDrama(input, { idempotencyKey: 'k-1' });
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].url, `${API}/dramas`);
  assert.deepEqual(calls[0].body, input);
});

test('listDramas filters by studio; listAnimeCatalogs reads the anime catalogs', async () => {
  const { client, calls } = stubbed(() => ({ object: 'list', data: [] }));
  await client.listDramas({ studio: 'anime' });
  await client.listAnimeCatalogs();
  await client.listDramaLooks();
  assert.deepEqual(calls.map((c) => `${c.method} ${c.url}`), [
    `GET ${API}/dramas?studio=anime`,
    `GET ${API}/dramas/looks?studio=anime`,
    `GET ${API}/dramas/looks`,
  ]);
});

test('addDramaEpisode and addDramaCast PATCH one key each; settings carry anime', async () => {
  const { client, calls } = stubbed();
  await client.addDramaEpisode('drm_1');
  await client.addDramaCast('drm_1', { kind: 'prop', name: 'The Blade' });
  await client.updateDrama('drm_1', { settings: { anime: { tempo: 'one_take', palette: null } } });
  assert.deepEqual(calls.map((c) => [c.method, c.url, c.body]), [
    ['PATCH', `${API}/dramas/drm_1`, { add_episode: true }],
    ['PATCH', `${API}/dramas/drm_1`, { add_cast: { kind: 'prop', name: 'The Blade' } }],
    ['PATCH', `${API}/dramas/drm_1`, { settings: { anime: { tempo: 'one_take', palette: null } } }],
  ]);
});

test('anime: engines and the elements list; pictures by role, takes and cast copies pass through', async () => {
  const { client, calls } = stubbed(() => ({ object: 'list', data: [] }));
  await client.listDramaEngines();
  await client.listDramaElements({ kind: 'character', q: 'rin' });
  await client.listDramaElements();
  const input = {
    idea: 'a duel', studio: 'anime', engine: 'kling',
    references: [{ role: 'start', url: 'https://x/start.png' }],
    cast: [{ name: 'Rin', traits: { gender: 'female', hair_color: 'black' }, style: 'brush-ink' }, { from_drama_id: 'drm_0', cast_id: 'c_7' }],
  };
  await client.createDrama(input, { idempotencyKey: 'k-2' });
  await client.updateDrama('drm_1', { import_cast: { from_drama_id: 'drm_0', cast_id: 'c_7' }, cast: { cast_id: 'c_1', style: null } });
  assert.deepEqual(calls.slice(0, 3).map((c) => `${c.method} ${c.url}`), [
    `GET ${API}/dramas/engines`,
    `GET ${API}/dramas/elements?kind=character&q=rin`,
    `GET ${API}/dramas/elements`,
  ]);
  assert.deepEqual(calls[3].body, input);
  assert.deepEqual(calls[4].body, { import_cast: { from_drama_id: 'drm_0', cast_id: 'c_7' }, cast: { cast_id: 'c_1', style: null } });
});
