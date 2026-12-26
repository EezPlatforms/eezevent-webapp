import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAnalyticsQueue } from '../src/lib/analyticsQueue.js';

test('analytics batches twenty events and preserves IDs across retries', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const batches = []; let fail = true;
  const queue = createAnalyticsQueue({ visitor: async () => 'visitor', platform: 'web', send: async value => { batches.push(value); if (fail) throw Error('offline'); } });
  for (let i = 0; i < 19; i++) queue.track(i + 1, 'search_impression', 'search');
  assert.equal(batches.length, 0);
  queue.track(20, 'search_impression', 'search');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(batches.length, 1);
  fail = false; await queue.flush();
  assert.equal(batches[0].events.length, 20);
  assert.deepEqual(batches[0].events, batches[1].events);
  await queue.flush(); assert.equal(batches.length, 2); queue.pause();
});

test('analytics pauses in background and limits its queue', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let active = true, release;
  const batches = [];
  const queue = createAnalyticsQueue({ visitor: async () => 'visitor', platform: 'ios', active: () => active, send: async value => { batches.push(value); if (batches.length === 1) await new Promise(resolve => { release = resolve; }); } });
  queue.track(-1, 'profile_visit', 'view');
  for (let i = 1; i <= 250; i++) queue.track(i, 'search_impression', 'search');
  await new Promise(resolve => setImmediate(resolve));
  active = false; release(); await new Promise(resolve => setImmediate(resolve));
  assert.equal(batches.length, 1);
  await queue.flush(); assert.equal(batches.length, 1);
  active = true;
  for (let i = 0; i < 12; i++) await queue.flush();
  assert.equal(batches.slice(1).flatMap(b => b.events).length, 200);
  assert.equal(batches[1].events[0].service_id, 51);
  queue.pause();
});

test('a failing analytics batch is abandoned after three attempts', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let attempts = 0;
  const queue = createAnalyticsQueue({ visitor: async () => 'visitor', platform: 'web', send: async () => { attempts++; throw Error('offline'); } });
  queue.track(1, 'profile_visit', 'view');
  for (let i = 0; i < 4; i++) await queue.flush();
  assert.equal(attempts, 3); queue.pause();
});

import { createExposureTracker } from '../src/lib/analyticsQueue.js';
test('visibility requires a continuous second and deduplicates within each search', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const calls = [];
  const tracker = createExposureTracker({ onExposure: (id, context) => calls.push([id, context]) });
  tracker.update([1], true, 'search-a');
  t.mock.timers.tick(600);
  tracker.update([1, 2], true, 'search-a');
  t.mock.timers.tick(400);
  assert.deepEqual(calls, [[1, 'search-a']]);
  tracker.update([], true, 'search-a');
  t.mock.timers.tick(1000);
  assert.equal(calls.length, 1);
  tracker.update([1, 2], true, 'search-a');
  t.mock.timers.tick(999); assert.equal(calls.length, 1);
  t.mock.timers.tick(1); assert.deepEqual(calls, [[1, 'search-a'], [2, 'search-a']]);
  tracker.update([1], true, 'search-b');
  t.mock.timers.tick(1000); assert.deepEqual(calls[2], [1, 'search-b']);
  tracker.pause();
});

test('backgrounding or an overlaid modal resets dwell time', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  let count = 0;
  const tracker = createExposureTracker({ onExposure: () => count++ });
  tracker.update([1], true, 'search');
  t.mock.timers.tick(900); tracker.update([1], false, 'search');
  t.mock.timers.tick(3000); assert.equal(count, 0);
  tracker.update([1], true, 'search');
  t.mock.timers.tick(999); assert.equal(count, 0);
  t.mock.timers.tick(1); assert.equal(count, 1); tracker.pause();
});
