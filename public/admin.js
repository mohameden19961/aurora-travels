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
const crudForm = document.getElementById('crudForm');
const crudSubmit = document.getElementById('crudSubmit');
const crudCancel = document.getElementById('crudCancel');
const crudStatus = document.getElementById('crudStatus');
const recordsList = document.getElementById('recordsList');

let requests = [];
let editingId = null;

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

const setCrudStatus = (message, type) => {
  crudStatus.className = type ? `form-status ${type}` : 'form-status';
  crudStatus.textContent = message;
};

const resetCrudForm = () => {
  crudForm.reset();
  editingId = null;
  crudSubmit.textContent = 'Ajouter le voyageur';
  crudCancel.hidden = true;
};

const renderRecords = () => {
  if (requests.length === 0) {
    recordsList.innerHTML = '<p class="records-empty">Aucune demande enregistrée.</p>';
    return;
  }

  recordsList.innerHTML = '';
  requests.forEach((request) => {
    const row = document.createElement('div');
    row.className = 'record-row';

    const info = document.createElement('div');
    info.className = 'record-info';
    const name = document.createElement('strong');
    name.textContent = request.name;
    const meta = document.createElement('small');
    meta.textContent = `${request.email} · ${request.destination}`;
    info.append(name, meta);

    const actions = document.createElement('div');
    actions.className = 'record-actions';

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.textContent = 'Modifier';
    editButton.addEventListener('click', () => {
      editingId = request.id;
      crudForm.elements.name.value = request.name;
      crudForm.elements.email.value = request.email;
      crudForm.elements.destination.value = request.destination;
      crudForm.elements.month.value = request.month;
      crudForm.elements.travelers.value = request.travelers;
      crudForm.elements.idea.value = request.idea || '';
      crudSubmit.textContent = 'Enregistrer';
      crudCancel.hidden = false;
      setCrudStatus('', '');
      crudForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-btn';
    deleteButton.textContent = 'Supprimer';
    deleteButton.addEventListener('click', async () => {
      if (!window.confirm(`Supprimer ${request.name} (${request.email}) ?`)) return;
      try {
        const response = await fetch(`/api/admin/requests/${request.id}`, { method: 'DELETE' });
        const result = await response.json();
        if (!result.ok) throw new Error(result.message);
        if (editingId === request.id) resetCrudForm();
        await loadRequests();
        setCrudStatus(result.message, 'success');
      } catch (error) {
        setCrudStatus(error.message || 'Suppression impossible.', 'error');
      }
    });

    actions.append(editButton, deleteButton);
    row.append(info, actions);
    recordsList.append(row);
  });
};

const loadRequests = async () => {
  try {
    const response = await fetch('/api/admin/requests');
    const result = await response.json();
    requests = result.requests || [];
    countLabel.textContent = `${requests.length} demande${requests.length > 1 ? 's' : ''}`;
    showPreview(null);
    renderRecords();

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

crudCancel.addEventListener('click', resetCrudForm);

crudForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(crudForm));
  if (['name', 'email', 'destination', 'month', 'travelers'].some((key) => !String(payload[key] || '').trim())) {
    return setCrudStatus('Renseignez tous les champs obligatoires.', 'error');
  }

  crudSubmit.disabled = true;
  try {
    const response = await fetch(editingId ? `/api/admin/requests/${editingId}` : '/api/admin/requests', {
      method: editingId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!result.ok) throw new Error(result.message || 'Opération impossible.');
    resetCrudForm();
    await loadRequests();
    setCrudStatus(result.message, 'success');
  } catch (error) {
    setCrudStatus(error.message || 'Opération impossible.', 'error');
  } finally {
    crudSubmit.disabled = false;
  }
});

loadRequests();
