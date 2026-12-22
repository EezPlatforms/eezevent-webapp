import assert from 'node:assert/strict';
import test from 'node:test';
import { venueSpacePayload, venueOptionPayload, formatVenuePrice, validateVenueSpaceImage, publicVenueInventory, venueViewerItems } from '../src/lib/venueSpaces.js';
import { fetchVenueSpaces, fetchVenueBookingOptions, saveVenueSpace, saveVenueBookingOption, uploadVenueSpaceImage, deleteVenueSpaceImage } from '../src/lib/api.js';

const draft = { name: ' Ballroom A ', capacity: '100', setup_minutes: '60', cleanup_minutes: '30', active: true };
const spaces = [{ id: 1, active: true }, { id: 2, active: false }, { id: 3, active: true }];

test('space writes send complete validated records and preserve inactive state', () => {
  assert.deepEqual(venueSpacePayload(draft), { name: 'Ballroom A', description: null, capacity: 100, setup_minutes: 60, cleanup_minutes: 30, active: true });
  assert.equal(venueSpacePayload({ ...draft, active: false }).active, false);
  for (const extra of [{ name: ' ' }, { capacity: '' }, { capacity: '0' }, { capacity: '1.5' }, { setup_minutes: '-1' }, { cleanup_minutes: '10081' }]) {
    assert.throws(() => venueSpacePayload({ ...draft, ...extra }));
  }
});

test('combined options keep configured capacity and exact decimal prices', () => {
  const result = venueOptionPayload({ ...draft, capacity: '250', space_ids: [1, 3], price_amount: '1250.50', currency: 'usd' }, spaces);
  assert.deepEqual(result, { name: 'Ballroom A', description: null, capacity: 250, active: true, space_ids: [1, 3], price_amount: '1250.50', currency: 'USD' });
  assert.equal(venueOptionPayload({ ...draft, space_ids: [1], price_amount: '', currency: 'USD' }, spaces).currency, null);
  assert.equal(venueOptionPayload({ ...draft, space_ids: [1], price_amount: '0', currency: 'USD' }, spaces).price_amount, '0');
  assert.equal(formatVenuePrice({ price_amount: null }), 'Custom quote');
});

test('options reject missing, duplicate, unknown, and inactive spaces and invalid prices', () => {
  for (const extra of [{ space_ids: [] }, { space_ids: [1, 1] }, { space_ids: [99] }, { space_ids: [2] }, { price_amount: '-1' }, { price_amount: '1.001' }, { price_amount: '1e3' }, { currency: 'US' }]) {
    assert.throws(() => venueOptionPayload({ ...draft, space_ids: [1], price_amount: '100.00', currency: 'USD', ...extra }, spaces));
  }
  assert.deepEqual(venueOptionPayload({ ...draft, active: false, space_ids: [2] }, spaces).space_ids, [2]);
});

test('space and option APIs use authenticated uncached reads and full JSON writes', async () => {
  const previousFetch = globalThis.fetch;
  const previousWindow = globalThis.window;
  const requests = [];
  globalThis.window = { localStorage: { getItem: () => JSON.stringify({ token: 'owner-session' }) } };
  globalThis.fetch = async (url, options) => {
    requests.push({ path: new URL(url, 'https://example.com').pathname, options });
    return { ok: true, json: async () => options.method ? { id: 1 } : [] };
  };
  try {
    const space = venueSpacePayload(draft);
    const option = venueOptionPayload({ ...draft, space_ids: [1] }, spaces);
    await fetchVenueSpaces(9);
    await fetchVenueBookingOptions(9);
    await saveVenueSpace(9, null, space);
    await saveVenueSpace(9, 1, { ...space, active: false });
    await saveVenueBookingOption(9, null, option);
    await saveVenueBookingOption(9, 2, option);
    assert.deepEqual(requests.map(({ path, options }) => [path, options.method || 'GET']), [
      ['/business/service/9/spaces', 'GET'], ['/business/service/9/booking-options', 'GET'],
      ['/business/service/9/spaces', 'POST'], ['/business/service/9/spaces/1', 'PUT'],
      ['/business/service/9/booking-options', 'POST'], ['/business/service/9/booking-options/2', 'PUT'],
    ]);
    assert.equal(requests[0].options.cache, 'no-store');
    assert.equal(requests[1].options.cache, 'no-store');
    assert.deepEqual(JSON.parse(requests[2].options.body), space);
    assert.equal(JSON.parse(requests[3].options.body).active, false);
    assert.deepEqual(JSON.parse(requests[5].options.body), option);
    for (const { options } of requests) {
      assert.equal(options.headers.get('Authorization'), 'Bearer owner-session');
      assert.equal(options.credentials, 'include');
    }
  } finally { globalThis.fetch = previousFetch; globalThis.window = previousWindow; }
});


test('space images validate type, size, and empty files', () => {
  validateVenueSpaceImage(new File(['photo'], 'room.png', { type: 'image/png' }));
  for (const file of [
    new File(['<svg/>'], 'room.svg', { type: 'image/svg+xml' }),
    new File([], 'empty.jpg', { type: 'image/jpeg' }),
    { type: 'image/webp', size: 5 * 1024 * 1024 + 1 },
  ]) assert.throws(() => validateVenueSpaceImage(file));
});

test('space image uploads use multipart and remove images without changing details', async () => {
  const previousFetch = globalThis.fetch;
  const previousWindow = globalThis.window;
  const requests = [];
  globalThis.window = { localStorage: { getItem: () => JSON.stringify({ token: 'owner-session' }) } };
  globalThis.fetch = async (url, options) => {
    requests.push({ path: new URL(url, 'https://example.com').pathname, options });
    return { ok: true, json: async () => ({ id: 1, image_url: options.method === 'POST' ? '/media/space.png' : null }) };
  };
  try {
    const file = new File(['photo'], 'room.png', { type: 'image/png' });
    const uploaded = await uploadVenueSpaceImage(9, 1, file);
    assert.ok(uploaded.image_url.endsWith('/media/space.png'));
    assert.equal((await deleteVenueSpaceImage(9, 1)).image_url, null);
    assert.deepEqual(requests.map(({path, options}) => [path, options.method]), [
      ['/business/service/9/spaces/1/image', 'POST'], ['/business/service/9/spaces/1/image', 'DELETE'],
    ]);
    assert.equal(requests[0].options.body.get('file').name, 'room.png');
    assert.equal(requests[0].options.headers.has('Content-Type'), false);
    for (const { options } of requests) assert.equal(options.headers.get('Authorization'), 'Bearer owner-session');
  } finally { globalThis.fetch = previousFetch; globalThis.window = previousWindow; }
});


test('public venue inventory supports older profiles and hides inactive or incomplete options', () => {
  assert.deepEqual(publicVenueInventory(null), { spaces: [], options: [] });
  assert.deepEqual(publicVenueInventory({ service: { type: 'VENUE_RENTALS' } }), { spaces: [], options: [] });
  const profile = {
    service: { type: 'VENUE_RENTALS' },
    venue_spaces: [{ id: 1, name: 'A' }, { id: 2, name: 'B' }, { id: 3, active: false }],
    venue_booking_options: [
      { id: 1, space_ids: [1,2] }, { id: 2, space_ids: [3] },
      { id: 3, space_ids: [1], active: false }, { id: 4, space_ids: [] }, { id: 5, space_ids: [99] },
    ],
  };
  assert.deepEqual(publicVenueInventory(profile).spaces.map(space => space.id), [1,2]);
  assert.deepEqual(publicVenueInventory(profile).options.map(option => option.id), [1]);
  assert.deepEqual(publicVenueInventory({ ...profile, service: { type: 'CATERING' } }), { spaces: [], options: [] });
});


test('venue popup groups keep image-free spaces and booking options separate', () => {
  const spaces = [
    { id: 1, name: 'A', capacity: 100, image_url: '/a.jpg' },
    { id: 2, name: 'B', capacity: 120, description: 'Private entrance' },
  ];
  const options = [
    { id: 1, name: 'A + B', capacity: 220, space_ids: [1, 2], price_amount: '2500.00', currency: 'USD' },
    { id: 2, name: 'A only', capacity: 100, space_ids: [1], price_amount: null },
  ];
  const groups = venueViewerItems(spaces, options);
  const items = [...groups.spaces, ...groups.options];
  assert.deepEqual(groups.spaces.map(item => item.title), ['A', 'B']);
  assert.deepEqual(groups.options.map(item => item.title), ['A + B', 'A only']);
  assert.equal(new Set(items.map(item => item.id)).size, 4);
  assert.equal(items[1].url, null);
  assert.match(items[1].notes, /120 guests/);
  assert.match(items[1].notes, /Private entrance/);
  assert.match(items[2].notes, /Included spaces: A, B/);
  assert.match(items[2].notes, /per booking/);
  assert.match(items[3].notes, /Custom quote/);
  assert.equal(venueViewerItems([{ id: 3, name: 'No photo', capacity: 50 }], []).spaces.length, 1);
  assert.deepEqual(venueViewerItems(spaces, []).options, []);
});

test('booking option collage uses only linked space photos in selection order', async () => {
  const { bookingOptionImages } = await import('../src/lib/venueSpaces.js');
  const photos = [{ id: 1, name: 'A', image_url: '/a.jpg' }, { id: 2, name: 'B' }, { id: 3, name: 'C', image_url: '/c.jpg' }];
  assert.deepEqual(bookingOptionImages({ space_ids: [3, 2, 3, 99] }, photos), [{ id: 3, name: 'C', url: '/c.jpg' }]);
  assert.deepEqual(bookingOptionImages({ space_ids: [2] }, photos), []);
});
