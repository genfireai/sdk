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

test('long form: a scene, a project link (null clears) and library elements', async () => {
  const { client, calls } = stubbed();
  await client.addDramaScene('drm_1', { prompt: 'She jumps the gap.', seconds: 6, after_clip_id: 'k_1', continues: false });
  await client.setDramaProject('drm_1', 'proj_1');
  await client.setDramaProject('drm_1', null);
  await client.importDramaElement('drm_1', 'el_1');
  await client.createDrama({ idea: 'a courier', studio: 'anime', project_id: 'proj_1', cast: [{ element_id: 'el_1' }] });
  await client.listDramaElements({ source: 'library', drama_id: 'drm_1' });
  assert.deepEqual(calls.slice(0, 4).map((c) => [c.method, c.url, c.body]), [
    ['PATCH', `${API}/dramas/drm_1`, { add_scene: { prompt: 'She jumps the gap.', seconds: 6, after_clip_id: 'k_1', continues: false } }],
    ['PATCH', `${API}/dramas/drm_1`, { project_id: 'proj_1' }],
    ['PATCH', `${API}/dramas/drm_1`, { project_id: null }],
    ['PATCH', `${API}/dramas/drm_1`, { import_cast: { element_id: 'el_1' } }],
  ]);
  assert.equal(calls[4].body.project_id, 'proj_1');
  assert.deepEqual(calls[4].body.cast, [{ element_id: 'el_1' }]);
  assert.equal(`${calls[5].method} ${calls[5].url}`, `GET ${API}/dramas/elements?source=library&drama_id=drm_1`);
});

test('publication: read, settings (null kept), preview, publish, the review and unpublish each hit their own route', async () => {
  const { client, calls } = stubbed(() => ({ object: 'drama_publication', state: null }));
  await client.getDramaPublication('drm_1');
  await client.updateDramaPublication('drm_1', { name: 'Last Duel', description: null, cover: { type: 'job', id: 't_1' } });
  await client.previewDramaPublication('drm_1', { tags: ['action'] });
  await client.publishDrama('drm_1', { show_prompts: true, show_canvas: false, is_discoverable: true });
  await client.publishDrama('drm_1');
  await client.confirmDramaReview('drm_1');
  await client.cancelDramaReview('drm_1');
  await client.unpublishDrama('drm_1');
  assert.deepEqual(calls.map((c) => [c.method, c.url, c.body]), [
    ['GET', `${API}/dramas/drm_1/publication`, undefined],
    ['PATCH', `${API}/dramas/drm_1/publication`, { settings: { name: 'Last Duel', description: null, cover: { type: 'job', id: 't_1' } } }],
    ['POST', `${API}/dramas/drm_1/publication/preview`, { settings: { tags: ['action'] } }],
    ['POST', `${API}/dramas/drm_1/publish`, { settings: { show_prompts: true, show_canvas: false, is_discoverable: true } }],
    ['POST', `${API}/dramas/drm_1/publish`, {}],
    ['POST', `${API}/dramas/drm_1/publication/review/confirm`, {}],
    ['POST', `${API}/dramas/drm_1/publication/review/cancel`, {}],
    ['POST', `${API}/dramas/drm_1/unpublish`, {}],
  ]);
});

test('published dramas: the page, related, comments, likes, the reaction, a report and a follow', async () => {
  const { client, calls } = stubbed(() => ({ object: 'list', data: [] }));
  await client.getPublishedDrama('last duel');
  await client.listRelatedDramas('last-duel', { filter: 'most_liked' });
  await client.listDramaComments('last-duel', { sort: 'newest' });
  await client.addDramaComment('last-duel', { text: 'Loved it.', parent_id: 'cm_1' });
  await client.likeDramaComment('last-duel', 'cm_1', true);
  await client.likeDramaComment('last-duel', 'cm_1');
  await client.deleteDramaComment('last-duel', 'cm_1');
  await client.reactToDrama('last-duel', 'dislike');
  await client.reactToDrama('last-duel', null);
  await client.reportDrama('last-duel', { reason: 'copyright', details: 'mine' });
  await client.followDramaAuthor('last-duel');
  await client.followDramaAuthor('last-duel', false);
  const P = `${API}/dramas/published/last-duel`;
  assert.deepEqual(calls.map((c) => [c.method, c.url, c.body]), [
    ['GET', `${API}/dramas/published/last%20duel`, undefined],
    ['GET', `${P}/related?filter=most_liked`, undefined],
    ['GET', `${P}/comments?sort=newest`, undefined],
    ['POST', `${P}/comments`, { text: 'Loved it.', parent_id: 'cm_1' }],
    ['POST', `${P}/comments/cm_1/like`, { on: true }],
    ['POST', `${P}/comments/cm_1/like`, {}],
    ['DELETE', `${P}/comments/cm_1`, undefined],
    ['POST', `${P}/reaction`, { reaction: 'dislike' }],
    ['POST', `${P}/reaction`, { reaction: null }],
    ['POST', `${P}/report`, { reason: 'copyright', details: 'mine' }],
    ['POST', `${P}/follow`, { on: true }],
    ['POST', `${P}/follow`, { on: false }],
  ]);
});
