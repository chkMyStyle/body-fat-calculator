import { calculateBodyFat, parseMeasurement } from './calculator.js';

const form = document.querySelector('#calculator');
const measurements = [form.elements.weight, form.elements.abdomen];
const formError = document.querySelector('#form-error');
const resultCard = document.querySelector('#result');
const resultTitle = document.querySelector('#result-title');
const percentage = document.querySelector('#body-fat');
const fatMass = document.querySelector('#fat-mass');
const leanMass = document.querySelector('#lean-mass');
const ringPortion = document.querySelector('#ring-portion');
const empty = document.querySelector('#result-empty');
const note = document.querySelector('#result-note');
const announcement = document.querySelector('#result-announcement');

const integer = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const fieldErrors = {
  required: 'Заполните это поле.',
  format: 'Введите число с одним десятичным знаком или без него.',
  'positive-finite': 'Введите положительное число.',
};

function setFieldError(input, message = '') {
  const error = document.getElementById(`${input.id}-error`);
  error.textContent = message;
  error.hidden = !message;
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

function resetResult() {
  if (!resultCard.hasAttribute('data-ready')) return;

  resultCard.removeAttribute('data-ready');
  percentage.textContent = '—';
  fatMass.textContent = '—';
  leanMass.textContent = '—';
  ringPortion.setAttribute('stroke-dasharray', '0 100');
  empty.textContent = 'Параметры изменились. Рассчитайте результат снова.';
  empty.hidden = false;
  note.hidden = true;
  announcement.textContent = empty.textContent;
}

function showResult(result) {
  resultCard.setAttribute('data-ready', '');
  percentage.textContent = `≈ ${integer.format(result.bodyFat)}%`;
  fatMass.textContent = `${decimal.format(result.fatMass)} кг`;
  leanMass.textContent = `${decimal.format(result.leanMass)} кг`;
  ringPortion.setAttribute('stroke-dasharray', `${result.bodyFat} ${100 - result.bodyFat}`);
  empty.hidden = true;
  note.hidden = false;
  announcement.textContent = `Процент жира ${percentage.textContent}. Жировая масса ${fatMass.textContent}. Безжировая масса ${leanMass.textContent}.`;

  if (window.matchMedia('(max-width: 719px)').matches) {
    resultTitle.focus({ preventScroll: true });
    resultCard.scrollIntoView({ block: 'start' });
  }
}

form.addEventListener('input', ({ target }) => {
  if (measurements.includes(target)) setFieldError(target);
  formError.hidden = true;
  resetResult();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  formError.hidden = true;

  const values = measurements.map((input) => {
    try {
      const value = parseMeasurement(input.value);
      setFieldError(input);
      return value;
    } catch (error) {
      setFieldError(input, fieldErrors[error.message]);
      return null;
    }
  });
  const invalidIndex = values.indexOf(null);
  if (invalidIndex !== -1) {
    resetResult();
    measurements[invalidIndex].focus();
    return;
  }

  let result;
  try {
    result = calculateBodyFat(form.elements.sex.value, ...values);
  } catch (error) {
    resetResult();
    formError.textContent = error.message === 'body-fat-range'
      ? 'Расчётный процент должен быть больше 0% и меньше 100%. Проверьте вес и обхват живота.'
      : 'Проверьте выбранный пол, вес и обхват живота.';
    formError.hidden = false;
    return;
  }
  showResult(result);
});
