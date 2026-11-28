const KG_PER_POUND = 0.45359237;
const CM_PER_INCH = 2.54;

export function parseMeasurement(input) {
  const value = input.trim();

  if (!value) throw new TypeError('required');
  if (!/^-?(?:\d+(?:[.,]\d)?|[.,]\d)$/.test(value)) {
    throw new TypeError('format');
  }

  const measurement = Number(value.replace(',', '.'));
  if (!Number.isFinite(measurement) || measurement <= 0) {
    throw new RangeError('positive-finite');
  }

  return measurement;
}

export function toImperial(weightKg, abdomenCm) {
  return {
    weightLb: weightKg / KG_PER_POUND,
    abdomenIn: abdomenCm / CM_PER_INCH,
  };
}

export function calculateBodyFat(sex, weightKg, abdomenCm) {
  if (sex !== 'male' && sex !== 'female') throw new TypeError('sex');
  if (!Number.isFinite(weightKg) || weightKg <= 0 ||
      !Number.isFinite(abdomenCm) || abdomenCm <= 0) {
    throw new RangeError('positive-finite');
  }

  const { weightLb, abdomenIn } = toImperial(weightKg, abdomenCm);
  const bodyFat = sex === 'male'
    ? -26.97 - 0.12 * weightLb + 1.99 * abdomenIn
    : -9.15 - 0.015 * weightLb + 1.27 * abdomenIn;

  if (!Number.isFinite(bodyFat) || bodyFat <= 0 || bodyFat >= 100) {
    throw new RangeError('body-fat-range');
  }

  const fatMass = weightKg * bodyFat / 100;
  return { bodyFat, fatMass, leanMass: weightKg - fatMass };
}
