import test from 'node:test';
import assert from 'node:assert/strict';
import { readings } from '../src/lib/spin-models.mjs';

const values = (demo, setting) => readings(demo, setting).map(row => Math.round(row.value * 100) / 100);
test('projection sees orthogonal axes equally and reverses at 180 degrees', () => {
  assert.deepEqual(values('measurement', 90), [50, 50]);
  assert.deepEqual(values('measurement', 180), [0, 100]);
});
test('phase affects X measurements while Z probabilities stay fixed', () => {
  assert.deepEqual(values('phase', 0), [50, 100]);
  assert.deepEqual(values('phase', 180), [50, 0]);
});
test('dephasing a Bell pair preserves Z agreement only', () => {
  assert.deepEqual(values('entanglement', 100), [100, 100]);
  assert.deepEqual(values('entanglement', 0), [100, 50]);
});
test('10 MHz resonant drive flips after 50 ns and returns after 100 ns', () => {
  assert.deepEqual(values('quantum-dot', 50), [0, 100]);
  assert.deepEqual(values('quantum-dot', 100), [100, 0]);
});
test('two spin channels give equal resistance at zero asymmetry', () => {
  assert.deepEqual(values('magnetoresistance', 1), [1, 1]);
  assert.deepEqual(values('magnetoresistance', 4), [1.6, 2.5]);
});
test('static offsets refocus at twice the pulse delay while free induction can disperse', () => {
  assert.deepEqual(values('spin-echo', 0), [100, 100]);
  assert.deepEqual(values('spin-echo', 20), [0, 100]);
  assert.deepEqual(values('spin-echo', 10), values('spin-echo', 10).toReversed());
});
test('junction conductance follows the cosine law and yields 66.7% endpoint TMR', () => {
  assert.deepEqual(values('tunneling', 0), [1.25, 0.8]);
  assert.deepEqual(values('tunneling', 90), [1, 1]);
  assert.deepEqual(values('tunneling', 180), [0.75, 1.33]);
});
test('phase damping leaves Z populations fixed and lowers purity', () => {
  assert.deepEqual(values('density-matrix', 100), [100, 100]);
  assert.deepEqual(values('density-matrix', 0), [50, 50]);
});
test('one Grover iteration finds the sole marked item among four', () => {
  assert.deepEqual(values('grover', 0), [25, 75]);
  assert.deepEqual(values('grover', 1), [100, 0]);
  assert.deepEqual(values('grover', 2), [25, 75]);
});
test('nonlocal spin signal falls to 1/e per diffusion length', () => {
  assert.deepEqual(values('spin-transport', 0), [100]);
  assert.deepEqual(values('spin-transport', 1), [36.79]);
  assert.deepEqual(values('spin-transport', 3), [4.98]);
});
