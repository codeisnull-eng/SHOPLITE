import assert from 'node:assert/strict';
import { test } from 'node:test';
import { strFromU8, unzipSync } from 'fflate';
import { dateKey, dayStart, shiftDate } from '../src/utils/businessDates.js';
import { makeSpreadsheet } from '../src/utils/spreadsheet.js';

test('business days follow Amman time', () => {
  assert.equal(dateKey(new Date('2026-12-18T22:00:00Z')), '2026-12-19');
  assert.equal(dayStart('2026-12-19').toISOString(), '2026-12-18T21:00:00.000Z');
  assert.equal(shiftDate('2026-12-19', -6), '2026-12-13');
});
test('spreadsheet contains Arabic text and numeric cells', () => {
  const files = unzipSync(makeSpreadsheet('المبيعات', [['الفاتورة','الإجمالي'], ['SL-1', 2.5]], true));
  const sheet = strFromU8(files['xl/worksheets/sheet1.xml']);
  assert.match(sheet, /الإجمالي/);
  assert.match(sheet, /<c r="B2"><v>2.5<\/v><\/c>/);
  assert.match(sheet, /rightToLeft="1"/);
});
