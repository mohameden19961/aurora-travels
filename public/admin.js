const select = document.getElementById('recipientSelect');
const form = document.getElementById('adminForm');
const status = document.getElementById('adminStatus');
const sendBtn = document.getElementById('sendBtn');
const previewCard = document.getElementById('previewCard');
const countLabel = document.getElementById('requestCount');
const subjectInput = document.getElementById('subjectInput');
const messageInput = document.getElementById('messageInput');
const broadcastBtn = document.getElementById('broadcastBtn');
const broadcastStatus = document.getElementById('broadcastStatus');
const broadcastSubject = document.getElementById('broadcastSubject');
const broadcastMessage = document.getElementById('broadcastMessage');
const broadcastCount = document.getElementById('broadcastCount');

let requests = [];

const setStatus = (message, type) => {
  status.className = type ? `form-status ${type}` : 'form-status';
  status.textContent = message;
};

const showPreview = (request) => {
  if (!request) {
    previewCard.hidden = true;
    return;
  }
  document.getElementById('previewName').textContent = request.name;
  document.getElementById('previewEmail').textContent = request.email;
  document.getElementById('previewDestination').textContent = request.destination;
  document.getElementById('previewTrip').textContent = `${request.month} · ${request.travelers}`;
  document.getElementById('previewIdea').textContent = request.idea || 'Aucune idée renseignée.';
  previewCard.hidden = false;
};

const loadRequests = async () => {
  try {
    const response = await fetch('/api/admin/requests');
    const result = await response.json();
    requests = result.requests || [];
    countLabel.textContent = `${requests.length} demande${requests.length > 1 ? 's' : ''}`;

    select.innerHTML = '<option value="">Choisir un voyageur…</option>';
    requests.forEach((request) => {
      const option = document.createElement('option');
      option.value = request.id;
      option.textContent = `${request.name} — ${request.email} — ${request.destination}`;
      select.append(option);
    });

    if (requests.length === 0) {
      select.innerHTML = '<option value="">Aucune demande enregistrée</option>';
    }
  } catch {
    select.innerHTML = '<option value="">Impossible de charger la base</option>';
    setStatus('Impossible de charger les demandes.', 'error');
  }

  try {
    const response = await fetch('/api/admin/recipients');
    const result = await response.json();
    broadcastCount.textContent = `${result.count} destinataire${result.count > 1 ? 's' : ''}`;
  } catch {
    broadcastCount.textContent = 'Destinataires indisponibles';
  }
};

select.addEventListener('change', () => {
  const request = requests.find((item) => String(item.id) === String(select.value));
  showPreview(request);
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  if (!select.value) return setStatus('Choisissez un destinataire.', 'error');
  if (!subjectInput.value.trim() || !messageInput.value.trim()) {
    return setStatus('Renseignez un objet et un message.', 'error');
  }

  setStatus('Envoi en cours…', '');
  sendBtn.disabled = true;
  sendBtn.textContent = 'Envoi en cours…';

  try {
    const response = await fetch('/api/admin/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        requestId: select.value,
        subject: subjectInput.value.trim(),
        message: messageInput.value.trim(),
      }),
    });
    const result = await response.json();
    setStatus(result.message || "L'envoi a échoué.", result.ok ? 'success' : 'error');
  } catch {
    setStatus('Serveur inaccessible.', 'error');
  } finally {
    sendBtn.disabled = false;
    sendBtn.innerHTML = "Envoyer l'email <span aria-hidden=\"true\">→</span>";
  }
});

const setBroadcastStatus = (message, type) => {
  broadcastStatus.className = type ? `form-status ${type}` : 'form-status';
  broadcastStatus.textContent = message;
};

broadcastBtn.addEventListener('click', async () => {
  if (!broadcastSubject.value.trim() || !broadcastMessage.value.trim()) {
    return setBroadcastStatus('Renseignez un objet et un message.', 'error');
  }

  setBroadcastStatus('Envoi groupé en cours…', '');
  broadcastBtn.disabled = true;
  broadcastBtn.textContent = 'Envoi en cours…';

  try {
    const response = await fetch('/api/admin/send-broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject: broadcastSubject.value.trim(),
        message: broadcastMessage.value.trim(),
      }),
    });
    const result = await response.json();
    setBroadcastStatus(result.message || "L'envoi groupé a échoué.", result.ok ? 'success' : 'error');
  } catch {
    setBroadcastStatus('Serveur inaccessible.', 'error');
  } finally {
    broadcastBtn.disabled = false;
    broadcastBtn.innerHTML = 'Envoyer à tous <span aria-hidden="true">→</span>';
  }
});

loadRequests();
