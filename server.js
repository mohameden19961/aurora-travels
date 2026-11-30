require('dotenv').config();

const express = require('express');
const nodemailer = require('nodemailer');
const { buildTripPlannerEmail, buildAdminEmail } = require('./email-template');
const {
  saveTripRequest,
  listTripRequests,
  listRecipientEmails,
  getTripRequest,
  updateTripRequest,
  deleteTripRequest,
  saveAdminEmail,
} = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

const validRequestPayload = (body) => {
  const { name, email, destination, month, travelers, idea } = body || {};
  if (!name || !email || !destination || !month || !travelers) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return {
    name: String(name).trim(),
    email: String(email).trim(),
    destination: String(destination).trim(),
    month: String(month).trim(),
    travelers: String(travelers).trim(),
    idea: String(idea || '').trim(),
  };
};

app.post('/api/trip-planner', async (req, res) => {
  const { name, email, destination, month, travelers, idea } = req.body || {};

  if (!name || !email || !destination || !month || !travelers) {
    return res.status(400).json({ ok: false, message: 'Please complete all required fields.' });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, message: 'Please enter a valid email address.' });
  }

  let requestId;
  try {
    requestId = saveTripRequest({ name, email, destination, month, travelers, idea });
  } catch (error) {
    console.error('Database insert failed:', error.message);
    return res.status(500).json({ ok: false, message: 'We could not save your request. Please try again.' });
  }

  const template = buildTripPlannerEmail({ name, email, destination, month, travelers, idea });

  const mail = {
    from: `"Aurora Trip Planner" <${process.env.GMAIL_USER}>`,
    to: process.env.GMAIL_USER,
    replyTo: email,
    subject: template.subject,
    text: template.text,
    html: template.html,
  };

  try {
    await transporter.sendMail(mail);
    return res.json({ ok: true, id: requestId, message: 'Your journey is in motion. We will be in touch shortly.' });
  } catch (error) {
    console.error('Mail delivery failed:', error.message);
    return res.status(502).json({
      ok: false,
      message: 'We could not send your request right now. Please try again in a moment.',
    });
  }
});

app.get('/api/admin/requests', (_req, res) => {
  res.json({ ok: true, requests: listTripRequests() });
});

app.post('/api/admin/requests', (req, res) => {
  const payload = validRequestPayload(req.body);
  if (!payload) {
    return res.status(400).json({ ok: false, message: 'Données invalides : nom, email, destination, mois et voyageurs sont requis.' });
  }
  const id = saveTripRequest(payload);
  return res.status(201).json({ ok: true, id, message: 'Voyageur ajouté.' });
});

app.put('/api/admin/requests/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!getTripRequest(id)) {
    return res.status(404).json({ ok: false, message: 'Voyageur introuvable.' });
  }
  const payload = validRequestPayload(req.body);
  if (!payload) {
    return res.status(400).json({ ok: false, message: 'Données invalides : nom, email, destination, mois et voyageurs sont requis.' });
  }
  updateTripRequest(id, payload);
  return res.json({ ok: true, id, message: 'Voyageur mis à jour.' });
});

app.delete('/api/admin/requests/:id', (req, res) => {
  const id = Number(req.params.id);
  if (deleteTripRequest(id) === 0) {
    return res.status(404).json({ ok: false, message: 'Voyageur introuvable.' });
  }
  return res.json({ ok: true, message: 'Voyageur supprimé.' });
});

app.post('/api/admin/send-email', async (req, res) => {
  const { requestId, subject, message } = req.body || {};

  const request = getTripRequest(Number(requestId));
  if (!request) {
    return res.status(404).json({ ok: false, message: 'Voyageur introuvable dans la base de données.' });
  }
  if (!String(subject || '').trim() || !String(message || '').trim()) {
    return res.status(400).json({ ok: false, message: 'Renseignez un objet et un message.' });
  }

  const template = buildAdminEmail({ name: request.name, subject: String(subject).trim(), message: String(message).trim() });

  try {
    await transporter.sendMail({
      from: `"Aurora Travels" <${process.env.GMAIL_USER}>`,
      to: request.email,
      replyTo: process.env.GMAIL_USER,
      subject: template.subject,
      text: template.text,
      html: template.html,
    });
    const id = saveAdminEmail({
      requestId: request.id,
      recipient: request.email,
      subject: template.subject,
      message: String(message).trim(),
    });
    return res.json({ ok: true, id, message: `Email envoyé à ${request.email}.` });
  } catch (error) {
    console.error('Admin mail delivery failed:', error.message);
    return res.status(502).json({ ok: false, message: "L'envoi a échoué. Réessayez dans un instant." });
  }
});

app.get('/api/admin/recipients', (_req, res) => {
  const emails = listRecipientEmails();
  res.json({ ok: true, count: emails.length, emails });
});

app.post('/api/admin/send-broadcast', async (req, res) => {
  const { subject, message } = req.body || {};

  if (!String(subject || '').trim() || !String(message || '').trim()) {
    return res.status(400).json({ ok: false, message: 'Renseignez un objet et un message.' });
  }

  const recipients = listRecipientEmails();
  if (recipients.length === 0) {
    return res.status(400).json({ ok: false, message: 'Aucun destinataire enregistré dans la base de données.' });
  }
  if (recipients.length > 400) {
    return res.status(413).json({ ok: false, message: 'Trop de destinataires pour un envoi groupé.' });
  }

  const template = buildAdminEmail({
    name: 'tous nos voyageurs',
    subject: String(subject).trim(),
    message: String(message).trim(),
  });

  try {
    await transporter.sendMail({
      from: `"Aurora Travels" <${process.env.GMAIL_USER}>`,
      to: process.env.GMAIL_USER,
      bcc: recipients.join(', '),
      replyTo: process.env.GMAIL_USER,
      subject: template.subject,
      text: template.text,
      html: template.html,
    });
    const id = saveAdminEmail({
      requestId: null,
      recipient: `Groupe (${recipients.length})`,
      subject: template.subject,
      message: String(message).trim(),
    });
    return res.json({ ok: true, id, count: recipients.length, message: `Email groupé envoyé à ${recipients.length} voyageur(s).` });
  } catch (error) {
    console.error('Broadcast mail delivery failed:', error.message);
    return res.status(502).json({ ok: false, message: "L'envoi groupé a échoué. Réessayez dans un instant." });
  }
});

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use((error, _req, res, _next) => {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ ok: false, message: 'Invalid request format.' });
  }
  console.error('Unexpected error:', error.message);
  return res.status(500).json({ ok: false, message: 'Something went wrong.' });
});

app.listen(PORT, () => {
  console.log(`Aurora Travels running at http://localhost:${PORT}`);
});
