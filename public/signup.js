const registerForm = document.getElementById('registerForm');
const otpForm = document.getElementById('otpForm');
const registerBtn = document.getElementById('registerBtn');
const registerStatus = document.getElementById('registerStatus');
const verifyBtn = document.getElementById('verifyBtn');
const resendBtn = document.getElementById('resendBtn');
const otpStatus = document.getElementById('otpStatus');
const otpEmail = document.getElementById('otpEmail');
const otpTimer = document.getElementById('otpTimer');

let currentEmail = '';
let expiresAt = 0;
let timerId = null;

const setStatus = (element, message, type) => {
  element.className = type ? `form-status full ${type}` : 'form-status full';
  element.textContent = message;
};

const stopTimer = () => {
  if (timerId) clearInterval(timerId);
  timerId = null;
};

const startTimer = (deadline) => {
  expiresAt = deadline;
  stopTimer();

  const tick = () => {
    const remaining = Math.max(0, expiresAt - Date.now());
    const seconds = Math.ceil(remaining / 1000);
    const minutes = String(Math.floor(seconds / 60)).padStart(2, '0');
    const secs = String(seconds % 60).padStart(2, '0');
    otpTimer.textContent = `${minutes}:${secs}`;
    if (remaining <= 0) {
      stopTimer();
      otpTimer.textContent = 'expiré';
    }
  };

  tick();
  timerId = setInterval(tick, 1000);
};

const showOtpStep = () => {
  registerForm.hidden = true;
  otpForm.hidden = false;
  otpEmail.textContent = currentEmail;
  otpForm.elements.code.focus();
};

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(registerForm));
  const name = String(data.name || '').trim();
  const email = String(data.email || '').trim();
  const password = String(data.password || '');
  const confirm = String(data.confirm || '');

  if (!name) return setStatus(registerStatus, 'Indiquez votre nom.', 'error');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return setStatus(registerStatus, 'Adresse email invalide.', 'error');
  }
  if (password.length < 8) {
    return setStatus(registerStatus, 'Le mot de passe doit contenir au moins 8 caractères.', 'error');
  }
  if (password !== confirm) {
    return setStatus(registerStatus, 'Les mots de passe ne correspondent pas.', 'error');
  }

  setStatus(registerStatus, 'Création du compte…', '');
  registerBtn.disabled = true;
  registerBtn.textContent = 'Envoi du code…';

  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.message || "L'inscription a échoué.");

    currentEmail = result.email || email.toLowerCase();
    setStatus(registerStatus, '', '');
    showOtpStep();
    startTimer(result.expiresAt || Date.now() + 10 * 60 * 1000);
    setStatus(otpStatus, result.message || 'Code envoyé. Vérifiez votre boîte mail.', 'success');
  } catch (error) {
    setStatus(registerStatus, error.message || 'Serveur inaccessible.', 'error');
  } finally {
    registerBtn.disabled = false;
    registerBtn.innerHTML = 'Créer mon compte <span aria-hidden="true">→</span>';
  }
});

otpForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const code = String(otpForm.elements.code.value || '').trim();
  if (!/^\d{6}$/.test(code)) {
    return setStatus(otpStatus, 'Saisissez le code à 6 chiffres.', 'error');
  }

  setStatus(otpStatus, 'Vérification…', '');
  verifyBtn.disabled = true;
  verifyBtn.textContent = 'Vérification…';

  try {
    const response = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentEmail, code }),
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.message || 'Code invalide.');

    stopTimer();
    otpTimer.textContent = 'vérifié';
    otpForm.elements.code.value = '';
    setStatus(otpStatus, result.message || 'Email vérifié.', 'success');
    verifyBtn.disabled = true;
    resendBtn.hidden = true;
    verifyBtn.textContent = 'Compte vérifié ✓';
  } catch (error) {
    setStatus(otpStatus, error.message || 'Serveur inaccessible.', 'error');
    verifyBtn.disabled = false;
    verifyBtn.innerHTML = 'Vérifier mon email <span aria-hidden="true">→</span>';
  }
});

resendBtn.addEventListener('click', async () => {
  if (!currentEmail) return;
  setStatus(otpStatus, 'Envoi d\'un nouveau code…', '');
  resendBtn.disabled = true;

  try {
    const response = await fetch('/api/auth/resend-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: currentEmail }),
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.message || "L'envoi a échoué.");

    startTimer(result.expiresAt || Date.now() + 10 * 60 * 1000);
    setStatus(otpStatus, result.message || 'Nouveau code envoyé.', 'success');
  } catch (error) {
    setStatus(otpStatus, error.message || 'Serveur inaccessible.', 'error');
  } finally {
    resendBtn.disabled = false;
  }
});
