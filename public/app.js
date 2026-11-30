const form = document.getElementById('plannerForm');
const submitBtn = document.getElementById('submitBtn');
const formStatus = document.getElementById('formStatus');
const ideaField = document.getElementById('ideaField');
const ideaCount = document.getElementById('ideaCount');

const updateCount = () => {
  ideaCount.textContent = `${ideaField.value.length} / ${ideaField.maxLength}`;
};

ideaField.addEventListener('input', updateCount);
updateCount();

const fail = (message) => {
  formStatus.className = 'form-status error';
  formStatus.textContent = message;
};

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(form));

  formStatus.className = 'form-status';
  formStatus.textContent = '';

  const required = ['name', 'email', 'destination', 'month', 'travelers', 'idea'];
  if (required.some((key) => !String(payload[key] || '').trim())) {
    return fail('Please complete every field, including your idea.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    return fail('Please enter a valid email address.');
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Sending…';

  try {
    const response = await fetch('/api/trip-planner', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    formStatus.textContent = result.message || 'Something went wrong. Please try again.';
    formStatus.classList.add(result.ok ? 'success' : 'error');
    if (result.ok) {
      form.reset();
      updateCount();
    }
  } catch {
    fail('Unable to reach the server. Please try again shortly.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Send my trip request <span aria-hidden="true">→</span>';
  }
});
