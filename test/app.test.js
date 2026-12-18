import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import notFound from '../src/middleware/notFound.js';

test('ShopLite interface includes its core workflow pages', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(html, /ShopLite \| Store dashboard/);
  for (const page of ['Dashboard', 'Products', 'Point of sale', 'Returns', 'Inventory', 'Purchase orders']) {
    assert.ok(html.includes(page), `Expected the interface to include ${page}`);
  }
});

test('unknown routes produce a JSON 404 payload', () => {
  let statusCode;
  let payload;
  notFound({ method: 'GET', originalUrl: '/missing' }, {
    status(code) { statusCode = code; return this; },
    json(body) { payload = body; return this; }
  });
  assert.equal(statusCode, 404);
  assert.deepEqual(payload, { success: false, message: 'Route not found: GET /missing' });
});
