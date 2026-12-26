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
const scaleMarker = document.createElement('span');
scaleMarker.className = 'scale-marker';
scaleMarker.setAttribute('aria-hidden', 'true');
const scaleValue = document.createElement('p');
scaleValue.className = 'scale-value';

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
  scaleMarker.remove();
  scaleValue.remove();
  announcement.textContent = empty.textContent;
}

function showScaleResult(sex, roundedBodyFat) {
  const row = document.getElementById(`scale-${sex}`);
  const bands = Array.from(row.querySelectorAll('[data-max]'));
  const index = bands.findIndex((band) => roundedBodyFat <= Number(band.dataset.max));
  const band = bands[index];
  const min = index === 0 ? 0 : Number(bands[index - 1].dataset.max) + 1;
  const max = Number(band.dataset.max);
  const position = (roundedBodyFat - min + 0.5) / (max - min + 1) * 100;
  scaleMarker.dataset.value = percentage.textContent;
  scaleMarker.style.setProperty('--marker-position', `${position}%`);
  band.append(scaleMarker);

  const label = document.getElementById(`scale-label-${band.dataset.level}`).textContent;
  scaleValue.textContent = label;
  row.querySelector('.scale-row-heading').append(scaleValue);
  return label;
}

function showResult(result, sex) {
  const roundedBodyFat = Math.round(result.bodyFat);
  resultCard.setAttribute('data-ready', '');
  percentage.textContent = `≈ ${integer.format(roundedBodyFat)}%`;
  fatMass.textContent = `${decimal.format(result.fatMass)} кг`;
  leanMass.textContent = `${decimal.format(result.leanMass)} кг`;
  ringPortion.setAttribute('stroke-dasharray', `${result.bodyFat} ${100 - result.bodyFat}`);
  empty.hidden = true;
  note.hidden = false;
  const scaleLabel = showScaleResult(sex, roundedBodyFat);
  announcement.textContent = `Процент жира ${percentage.textContent}. Диапазон шкалы — ${scaleLabel}. Жировая масса ${fatMass.textContent}. Безжировая масса ${leanMass.textContent}.`;

  if (window.matchMedia('(max-width: 719px)').matches) {
    resultTitle.focus({ preventScroll: true });
    resultCard.scrollIntoView({ block: 'start' });
  }
}

function openCalculatorFromLegacyLink() {
  if (window.location.hash !== '#measurements') return;

  const { pathname, search } = window.location;
  window.history.replaceState(window.history.state, '', pathname + search);
  window.scrollTo(0, 0);
}

openCalculatorFromLegacyLink();
window.addEventListener('hashchange', openCalculatorFromLegacyLink);

document.querySelector('#measurement-help').addEventListener('click', () => {
  const heading = document.querySelector('#measurement-title');
  heading.focus({ preventScroll: true });
  heading.closest('section').scrollIntoView({ block: 'start' });
});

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

  const sex = form.elements.sex.value;
  let result;
  try {
    result = calculateBodyFat(sex, ...values);
  } catch (error) {
    resetResult();
    formError.textContent = error.message === 'body-fat-range'
      ? 'Расчётный процент должен быть больше 0% и меньше 100%. Проверьте вес и обхват живота.'
      : 'Проверьте выбранный пол, вес и обхват живота.';
    formError.hidden = false;
    return;
  }
  showResult(result, sex);
});

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  const workers = navigator.serviceWorker;
  const button = document.getElementById("applyUpdate");
  const version = document.querySelector('meta[name="app-version"]').content;
  const askVersion = () => workers.controller?.postMessage("get-version");

  workers.addEventListener("message", event => {
    if (event.source === workers.controller && event.data?.type === "app-version") {
      button.hidden = event.data.version === version;
    }
  });
  button.onclick = () => location.replace(new URL("./", location.href));
  workers.addEventListener("controllerchange", askVersion);
  workers.register("./sw.js", { updateViaCache: "none" }).then(registration => {
    askVersion();
    const check = () => {
      if (navigator.onLine) registration.update().catch(() => {});
    };
    check();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
    window.addEventListener("pageshow", event => { if (event.persisted) check(); });
    window.addEventListener("online", check);
  }).catch(() => {});
}
