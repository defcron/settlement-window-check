import { reconcile } from './ledger.mjs';
const element = (id) => document.getElementById(id);
let result;
async function sample() {
  try {
    const response = await fetch('./sample.json');
    if (!response.ok) throw new Error('Could not load example');
    element('records').value = JSON.stringify(await response.json(), null, 2);
  } catch (error) {
    element('result').textContent = error.message;
  }
}
function invalidate() {
  result = undefined;
  element('export').disabled = true;
}
for (const id of ['records', 'start', 'end']) element(id).addEventListener('input', invalidate);
element('sample').addEventListener('click', () => { invalidate(); sample(); });
element('run').addEventListener('click', () => {
  invalidate();
  try {
    result = reconcile(JSON.parse(element('records').value), element('start').value, element('end').value);
    element('result').textContent = JSON.stringify(result, null, 2);
    element('export').disabled = false;
  } catch (error) {
    element('result').textContent = error.message;
  }
});
element('export').addEventListener('click', () => {
  if (!result) return;
  const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'settlement-window.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
sample();
