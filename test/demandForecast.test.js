import test from 'node:test';
import assert from 'node:assert/strict';
import { forecastDemand } from '../src/utils/demandForecast.js';
import { shiftDate } from '../src/utils/businessDates.js';

test('sparse history uses an explicit baseline', () => {
  const result = forecastDemand([{day:'2026-12-01',units:4}], '2026-12-03');
  assert.equal(result.method,'baseline');
  assert.equal(result.total,28);
  assert.equal(result.mae,null);
  assert.equal(result.days[0].day,'2026-12-03');
});
test('weekly pattern can be learned and evaluated on a held-out week', () => {
  const series = Array.from({length:84},(_,i)=>({day:shiftDate('2026-09-01',i),units:[4,6,8,10,15,20,12][i%7]}));
  const result = forecastDemand(series,'2026-11-25');
  assert.equal(result.method,'ridge');
  assert.ok(result.mae < result.baselineMae);
  assert.equal(result.days.length,7);
  assert.ok(result.days.every(d=>Number.isFinite(d.units) && d.units>=0));
  assert.deepEqual(result.days.map(d=>d.day),Array.from({length:7},(_,i)=>shiftDate('2026-11-25',i)));
});
test('empty history has no invented demand', () => {
  const result=forecastDemand([],'2026-12-20');
  assert.equal(result.total,0);
  assert.equal(result.method,'baseline');
});
