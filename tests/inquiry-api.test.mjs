import assert from 'node:assert/strict';
import test from 'node:test';
import { sendVendorInquiry } from '../src/lib/api.js';
import { safeReturnPath } from '../src/lib/returnPath.js';

test('inquiry uses the mobile API contract and active auth header', async () => {
  const originalFetch = globalThis.fetch;
  const originalWindow = globalThis.window;
  globalThis.window = { localStorage: { getItem: () => JSON.stringify({ token: 'test-session' }) } };
  let request;
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, json: async () => ({ inquiry_id: 1 }) };
  };
  try {
    await sendVendorInquiry({ serviceId: '109', eventId: '22', message: '  Is this package available?  ' });
    assert.equal(new URL(request.url, 'https://example.com').pathname, '/inquiries/v2/inquiries');
    assert.equal(request.options.method, 'POST');
    assert.equal(request.options.headers.get('Authorization'), 'Bearer test-session');
    assert.deepEqual(JSON.parse(request.options.body), { vendor_id: 109, event_id: 22, message: 'Is this package available?' });
    await assert.rejects(() => sendVendorInquiry({serviceId:'109'}), /Select a vendor and event/);
  } finally { globalThis.fetch = originalFetch; globalThis.window = originalWindow; }
});

test('login, signup, and event creation retain a safe vendor continuation', () => {
  const profile = '/vendors/109?inquiry=1&returnTo=%2Fsearch-vendors%3Fzipcode%3D28277';
  assert.equal(safeReturnPath(profile), profile);
  const create = `/events/new?returnTo=${encodeURIComponent(profile)}`;
  assert.equal(safeReturnPath(create), create);
  for (const target of ['https://example.com', '//example.com', '/\\example.com', undefined]) assert.equal(safeReturnPath(target), '/');
});

test('venue inquiries send selected IDs and guest counts without client-provided snapshots', async () => {
  const originalFetch = globalThis.fetch;
  let payload;
  globalThis.fetch = async (url, options) => { payload = JSON.parse(options.body); return { ok: true, json: async () => ({ inquiry_id: 1 }) }; };
  try {
    await sendVendorInquiry({ serviceId: '9', eventId: '22', bookingOptionId: '3', guestCount: '150', message: 'Please quote' });
    assert.deepEqual(payload, { vendor_id: 9, event_id: 22, booking_option_id: 3, guest_count: 150, message: 'Please quote' });
    for (const guestCount of ['', '0', '1.5', '-2']) await assert.rejects(() => sendVendorInquiry({ serviceId:9, eventId:22, bookingOptionId:3, guestCount }), /guest count/);
    const profile = '/vendors/venue?inquiry=1&bookingOption=3&inquiryEvent=22';
    assert.equal(safeReturnPath(profile), profile);
    assert.equal(safeReturnPath(`/events/new?returnTo=${encodeURIComponent(profile)}`), `/events/new?returnTo=${encodeURIComponent(profile)}`);
  } finally { globalThis.fetch = originalFetch; }
});
