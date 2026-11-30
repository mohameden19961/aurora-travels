require('dotenv').config();

const crypto = require('crypto');
const express = require('express');
const nodemailer = require('nodemailer');
const { buildTripPlannerEmail, buildAdminEmail, buildOtpEmail } = require('./email-template');
const {
  saveTripRequest,
  listTripRequests,
  listRecipientEmails,
  getTripRequest,
  updateTripRequest,
  deleteTripRequest,
  saveAdminEmail,
  getUserByEmail,
  createUser,
  updateUserPending,
  markUserVerified,
  replaceOtp,
  getActiveOtp,
  incrementOtpAttempts,
  consumeOtp,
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

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const validEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
};

const generateOtp = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
const hashOtp = (code) => crypto.createHash('sha256').update(code).digest('hex');

const safeEqualHex = (a, b) => {
  const left = Buffer.from(String(a), 'hex');
  const right = Buffer.from(String(b), 'hex');
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};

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

const sendOtpEmail = async ({ name, email, code }) => {
  const template = buildOtpEmail({ name, code, expiresMinutes: OTP_TTL_MS / 60000 });
  await transporter.sendMail({
    from: `"Aurora Travels" <${process.env.GMAIL_USER}>`,
    to: email,
    replyTo: process.env.GMAIL_USER,
    subject: template.subject,
    text: template.text,
    html: template.html,
  });
};

const issueOtp = async ({ name, email }) => {
  const code = generateOtp();
  const expiresAt = Date.now() + OTP_TTL_MS;
  replaceOtp({ email, codeHash: hashOtp(code), expiresAt });
  await sendOtpEmail({ name, email, code });
  return expiresAt;
};

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  if (!cleanName) {
    return res.status(400).json({ ok: false, message: 'Indiquez votre nom.' });
  }
  if (!validEmail(cleanEmail)) {
    return res.status(400).json({ ok: false, message: 'Adresse email invalide.' });
  }
  if (cleanPassword.length < 8) {
    return res.status(400).json({ ok: false, message: 'Le mot de passe doit contenir au moins 8 caractères.' });
  }

  const existingUser = getUserByEmail(cleanEmail);
  if (existingUser && existingUser.verified) {
    return res.status(409).json({ ok: false, message: 'Cette adresse est déjà inscrite et vérifiée.' });
  }

  try {
    if (existingUser) {
      updateUserPending(existingUser.id, { name: cleanName, passwordHash: hashPassword(cleanPassword) });
    } else {
      createUser({ name: cleanName, email: cleanEmail, passwordHash: hashPassword(cleanPassword) });
    }
  } catch (error) {
    console.error('User upsert failed:', error.message);
    return res.status(500).json({ ok: false, message: "L'inscription a échoué. Réessayez." });
  }

  try {
    const expiresAt = await issueOtp({ name: cleanName, email: cleanEmail });
    return res.json({
      ok: true,
      email: cleanEmail,
      expiresAt,
      message: 'Un code à 6 chiffres vient de vous être envoyé. Il expire dans 10 minutes.',
    });
  } catch (error) {
    console.error('OTP mail delivery failed:', error.message);
    return res.status(502).json({ ok: false, message: "Impossible d'envoyer le code de vérification. Réessayez dans un instant." });
  }
});

app.post('/api/auth/verify-otp', (req, res) => {
  const { email, code } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCode = String(code || '').trim();

  if (!validEmail(cleanEmail)) {
    return res.status(400).json({ ok: false, message: 'Adresse email invalide.' });
  }
  if (!/^\d{6}$/.test(cleanCode)) {
    return res.status(400).json({ ok: false, message: 'Le code doit contenir 6 chiffres.' });
  }

  const user = getUserByEmail(cleanEmail);
  if (!user) {
    return res.status(404).json({ ok: false, message: 'Aucune inscription trouvée pour cette adresse.' });
  }
  if (user.verified) {
    return res.json({ ok: true, email: cleanEmail, message: 'Votre compte est déjà vérifié.' });
  }

  const otp = getActiveOtp(cleanEmail);
  if (!otp) {
    return res.status(400).json({ ok: false, message: 'Aucun code actif. Demandez un nouveau code.' });
  }
  if (Date.now() > otp.expires_at) {
    consumeOtp(otp.id);
    return res.status(410).json({ ok: false, message: 'Ce code a expiré. Demandez un nouveau code.' });
  }
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    return res.status(429).json({ ok: false, message: 'Trop de tentatives. Demandez un nouveau code.' });
  }

  if (!safeEqualHex(hashOtp(cleanCode), otp.code_hash)) {
    incrementOtpAttempts(otp.id);
    const remaining = Math.max(0, OTP_MAX_ATTEMPTS - (otp.attempts + 1));
    return res.status(400).json({ ok: false, message: `Code incorrect. ${remaining} tentative(s) restante(s).` });
  }

  consumeOtp(otp.id);
  markUserVerified(cleanEmail);
  return res.json({ ok: true, email: cleanEmail, message: 'Email vérifié. Votre inscription est confirmée !' });
});

app.post('/api/auth/resend-otp', async (req, res) => {
  const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
  if (!validEmail(cleanEmail)) {
    return res.status(400).json({ ok: false, message: 'Adresse email invalide.' });
  }

  const user = getUserByEmail(cleanEmail);
  if (!user) {
    return res.status(404).json({ ok: false, message: 'Aucune inscription trouvée pour cette adresse.' });
  }
  if (user.verified) {
    return res.status(409).json({ ok: false, message: 'Ce compte est déjà vérifié.' });
  }

  try {
    const expiresAt = await issueOtp({ name: user.name, email: cleanEmail });
    return res.json({
      ok: true,
      email: cleanEmail,
      expiresAt,
      message: 'Un nouveau code vous a été envoyé. Il expire dans 10 minutes.',
    });
  } catch (error) {
    console.error('OTP resend failed:', error.message);
    return res.status(502).json({ ok: false, message: "Impossible d'envoyer un nouveau code. Réessayez dans un instant." });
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
