import test from 'node:test';
import assert from 'node:assert/strict';
import { shiftMonth, monthLabel, calendarCells } from '../src/lib/publicCalendar.js';

test('calendar month navigation handles year boundaries and leap February', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2027-01', -1), '2026-12');
  assert.equal(monthLabel('2028-02'), 'February 2028');
  const cells = calendarCells({ month: '2028-02', days: Array.from({ length: 29 }, (_, i) => ({ date: `2028-02-${String(i + 1).padStart(2, '0')}`, status: 'free' })) });
  assert.equal(cells.filter(Boolean).length, 29);
  assert.equal(cells.indexOf(cells.find(Boolean)), 2);
});

test('anonymous time ranges format in the venue timezone and identify overnight endings', async () => {
  const { bookedRangeLabel } = await import('../src/lib/publicCalendar.js');
  assert.equal(bookedRangeLabel({ start_time: '2027-01-10T11:00:00-05:00', end_time: '2027-01-10T15:00:00-05:00' }, 'America/New_York', '2027-01-10'), '11:00 AM–3:00 PM');
  assert.equal(bookedRangeLabel({ start_time: '2027-01-10T23:00:00-05:00', end_time: '2027-01-11T00:00:00-05:00' }, 'America/New_York', '2027-01-10'), '11:00 PM–12:00 AM (next day)');
});

test('booked space labels and keys distinguish simultaneous room bookings', async () => {
  const { bookedSpacesLabel, bookedRangeKey } = await import('../src/lib/publicCalendar.js');
  const a = { start_time: 'start', end_time: 'end', scope: 'spaces', spaces: [{ id: 1, name: 'Chapel' }] };
  const b = { ...a, spaces: [{ id: 2, name: 'Glasshouse' }] };
  assert.equal(bookedSpacesLabel(a), 'Chapel');
  assert.notEqual(bookedRangeKey(a), bookedRangeKey(b));
  assert.equal(bookedSpacesLabel({ spaces: [], scope: 'entire_venue' }), 'Entire venue');
  assert.equal(bookedSpacesLabel({ spaces: [], scope: 'unspecified' }), 'Space details unavailable');
});
