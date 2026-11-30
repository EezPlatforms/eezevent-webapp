import test from 'node:test';
import assert from 'node:assert/strict';
import { vendorSocialLinks } from '../src/lib/vendorSocialLinks.js';

test('social profiles include supported fields and normalize external URLs', () => {
  const links = vendorSocialLinks({ instagram: ' instagram.com/vendor ', facebook: 'https://example.com', twitter: '//x.com/vendor', linkedin: 'http://linkedin.com/company/vendor' });
  assert.deepEqual(links.map(link => link.key), ['instagram', 'facebook', 'twitter', 'linkedin']);
  assert.equal(links[0].href, 'https://instagram.com/vendor');
  assert.equal(links[2].href, 'https://x.com/vendor');
});

test('empty, malformed, and unsafe links are omitted', () => {
  assert.deepEqual(vendorSocialLinks(), []);
  assert.deepEqual(vendorSocialLinks({ instagram: '  ', facebook: 'javascript:alert(1)', twitter: 'https://', linkedin: 'data:text/html,hello' }), []);
});
