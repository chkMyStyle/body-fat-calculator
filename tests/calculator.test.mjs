import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateBodyFat, parseMeasurement, toImperial } from '../calculator.js';

const referenceCases = [
  ['male', 69, 81, 18.2364, 12.5831, 56.4169],
  ['male', 62, 73, 13.8205, 8.5687, 53.4313],
  ['male', 75, 93, 26.0506, 19.5380, 55.4620],
  ['male', 65, 77, 16.1607, 10.5045, 54.4955],
  ['female', 69, 81, 29.0682, 20.0571, 48.9429],
  ['female', 75, 93, 34.8698, 26.1523, 48.8477],
];

function assertClose(actual, expected, tolerance = 0.01) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `Expected ${actual} to be within ${tolerance} of ${expected}`);
}

for (const [sex, weight, abdomen, bodyFat, fatMass, leanMass] of referenceCases) {
  test(`Taylor–McClung: ${sex}, ${weight} kg, ${abdomen} cm`, () => {
    const result = calculateBodyFat(sex, weight, abdomen);
    assertClose(result.bodyFat, bodyFat);
    assertClose(result.fatMass, fatMass);
    assertClose(result.leanMass, leanMass);
    assertClose(result.fatMass + result.leanMass, weight, 1e-12);
  });
}

test('converts kilograms to pounds and centimeters to inches', () => {
  assert.deepEqual(toImperial(0.45359237, 2.54), { weightLb: 1, abdomenIn: 1 });
  const { weightLb, abdomenIn } = toImperial(75, 93);
  assertClose(weightLb, 165.3466966387, 1e-9);
  assertClose(abdomenIn, 36.6141732283, 1e-9);
});

test('accepts point, comma and one decimal place without rounding before calculation', () => {
  assert.equal(parseMeasurement(' 75,5 '), 75.5);
  assert.equal(parseMeasurement('93.4'), 93.4);
  assert.equal(parseMeasurement(',5'), 0.5);
  const { bodyFat, fatMass, leanMass } = calculateBodyFat('male', 75.5, 93.4);
  assertClose(bodyFat, 26.2317095972312, 1e-9);
  assertClose(fatMass, 75.5 * bodyFat / 100, 1e-12);
  assertClose(fatMass + leanMass, 75.5, 1e-12);
});

test('uses the sex-specific coefficients for the same measurements', () => {
  assertClose(calculateBodyFat('male', 75, 93).bodyFat, 26.0506);
  assertClose(calculateBodyFat('female', 75, 93).bodyFat, 34.8698);
  assert.throws(() => calculateBodyFat('unknown', 75, 93), { message: 'sex' });
});

test('rejects invalid or missing input text', () => {
  for (const value of ['', '   ']) {
    assert.throws(() => parseMeasurement(value), { message: 'required' });
  }
  for (const value of ['abc', '75 кг', '1e2', 'NaN', 'Infinity', '75,55', '75.,5']) {
    assert.throws(() => parseMeasurement(value), { message: 'format' });
  }
  for (const value of ['0', '0,0', '-2.5', '9'.repeat(400)]) {
    assert.throws(() => parseMeasurement(value), { message: 'positive-finite' });
  }
});

test('rejects invalid numeric inputs and percentages outside the open interval', () => {
  for (const value of [0, -1, NaN, Infinity, '75', undefined]) {
    assert.throws(() => calculateBodyFat('male', value, 93), RangeError);
    assert.throws(() => calculateBodyFat('female', 75, value), RangeError);
  }
  assert.throws(() => calculateBodyFat('male', 75, 30), { message: 'body-fat-range' });
  assert.throws(() => calculateBodyFat('female', 75, 250), { message: 'body-fat-range' });
  assert.throws(() => calculateBodyFat('male', Number.MAX_VALUE, 93), { message: 'body-fat-range' });
});
