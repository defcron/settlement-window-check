import test from 'node:test';
import assert from 'node:assert/strict';
import { formatAmount, reconcile } from './ledger.mjs';

const start = '2026-12-20T00:00:00Z';
const end = '2026-12-21T00:00:00Z';
const payment = (overrides = {}) => ({
  id: 'p', type: 'payment', currency: 'CAD', amount: '10.10', at: start, ...overrides,
});
const refund = (overrides = {}) => ({
  id: 'r', type: 'refund', paymentId: 'p', currency: 'CAD', amount: '1.01', at: start, ...overrides,
});

test('uses exact minor units and keeps currencies separate', () => {
  assert.deepEqual(reconcile([refund(), payment(), payment({ id: 'q', currency: 'USD', amount: '0.20' })], start, end), [
    { currency: 'CAD', received: '10.10', refunded: '1.01', net: '9.09', count: 2 },
    { currency: 'USD', received: '0.20', refunded: '0.00', net: '0.20', count: 1 },
  ]);
  assert.equal(formatAmount(-1n), '-0.01');
});

test('window is half open and recognizes refunds of earlier payments', () => {
  const rows = [payment({ at: '2026-12-19T23:59:59Z' }), refund(), payment({ id: 'later', at: end })];
  assert.deepEqual(reconcile(rows, start, end), [
    { currency: 'CAD', received: '0.00', refunded: '1.01', net: '-1.01', count: 1 },
  ]);
});

test('rejects duplicates and invalid amounts', () => {
  assert.throws(() => reconcile([payment(), payment()], start, end), /duplicate/);
  for (const amount of ['0', '-1', '1.001', '1e2', 1.2, 'NaN']) {
    assert.throws(() => reconcile([payment({ amount })], start, end), /amount/);
  }
});

test('rejects missing, mismatched and excessive refunds', () => {
  assert.throws(() => reconcile([refund()], start, end), /not found/);
  assert.throws(() => reconcile([payment(), refund({ currency: 'USD' })], start, end), /mismatch/);
  assert.throws(() => reconcile([payment(), refund({ amount: '10.11' })], start, end), /exceeds/);
  assert.throws(() => reconcile([payment(), refund(), refund({ id: 'r2', amount: '10' })], start, end), /exceeds/);
});

test('rejects invalid dates and reversed windows', () => {
  assert.throws(() => reconcile([], end, start), /after/);
  assert.throws(() => reconcile([], '2026-02-30T00:00:00Z', end), /calendar/);
  assert.throws(() => reconcile([payment({ at: '2026-12-20' })], start, end), /timestamp/);
  assert.deepEqual(reconcile([], start, end), []);
});

test('rejects unsupported currencies and malformed records', () => {
  assert.throws(() => reconcile([payment({ currency: 'JPY' })], start, end), /currency/);
  assert.throws(() => reconcile([null], start, end), /object/);
  assert.throws(() => reconcile({}, start, end), /array/);
});
