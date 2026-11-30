import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatNumberID,
  formatRupiah,
  parseNumberID,
  formatLiveInputID,
  formatPercentID,
} from './numberFormat';

test('formatNumberID uses dot thousands separator and comma decimal', () => {
  assert.equal(formatNumberID(1250000), '1.250.000');
  assert.equal(formatNumberID(1250000.5, 2), '1.250.000,50');
  assert.equal(formatNumberID(0), '0');
});

test('formatRupiah formats positive and negative IDR amounts cleanly', () => {
  assert.equal(formatRupiah(250000), 'Rp 250.000');
  assert.equal(formatRupiah(-75000), '-Rp 75.000');
  assert.equal(formatRupiah(0), 'Rp 0');
});

test('parseNumberID parses Indonesian formatted numbers into JS numbers', () => {
  assert.equal(parseNumberID('1.250.000'), 1250000);
  assert.equal(parseNumberID('1.250.000,75'), 1250000.75);
  assert.equal(parseNumberID('Rp 3.500.000'), 3500000);
  assert.equal(parseNumberID(''), 0);
});

test('formatLiveInputID formats live typing without losing decimal comma', () => {
  assert.deepEqual(formatLiveInputID('1500000', { allowDecimal: false }), {
    display: '1.500.000',
    numericValue: 1500000,
  });
  assert.deepEqual(formatLiveInputID('1250,', { allowDecimal: true }), {
    display: '1.250,',
    numericValue: 1250,
  });
  assert.deepEqual(formatLiveInputID('1250,456', { allowDecimal: true, maxDecimals: 2 }), {
    display: '1.250,45',
    numericValue: 1250.45,
  });
});

test('formatPercentID formats Indonesian percentage', () => {
  assert.equal(formatPercentID(11, 0), '11%');
  assert.equal(formatPercentID(2.5, 1), '2,5%');
});
