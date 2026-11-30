const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

const db = new DatabaseSync(path.join(dataDir, 'aurora.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS trip_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    destination TEXT NOT NULL,
    month TEXT NOT NULL,
    travelers TEXT NOT NULL,
    idea TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS admin_emails (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER,
    recipient TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    verified INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS otp_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    consumed INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_otp_codes_email ON otp_codes (email, consumed)
`);

const saveTripRequest = ({ name, email, destination, month, travelers, idea }) => {
  const result = db
    .prepare(
      `INSERT INTO trip_requests (name, email, destination, month, travelers, idea)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(name, email, destination, month, travelers, idea || '');
  return Number(result.lastInsertRowid);
};

const listTripRequests = () =>
  db
    .prepare(
      `SELECT id, name, email, destination, month, travelers, idea, created_at
       FROM trip_requests ORDER BY id DESC LIMIT 200`
    )
    .all();

const getTripRequest = (id) =>
  db.prepare('SELECT id, name, email, destination, month, travelers, idea FROM trip_requests WHERE id = ?').get(id);

const updateTripRequest = (id, { name, email, destination, month, travelers, idea }) => {
  const result = db
    .prepare(
      `UPDATE trip_requests
       SET name = ?, email = ?, destination = ?, month = ?, travelers = ?, idea = ?
       WHERE id = ?`
    )
    .run(name, email, destination, month, travelers, idea || '', id);
  return Number(result.changes);
};

const deleteTripRequest = (id) => {
  const result = db.prepare('DELETE FROM trip_requests WHERE id = ?').run(id);
  return Number(result.changes);
};

const listRecipientEmails = () =>
  db
    .prepare(
      `SELECT DISTINCT email FROM trip_requests
       WHERE email IS NOT NULL AND TRIM(email) <> '' ORDER BY email`
    )
    .all()
    .map((row) => row.email);

const saveAdminEmail = ({ requestId, recipient, subject, message }) => {
  const result = db
    .prepare(
      `INSERT INTO admin_emails (request_id, recipient, subject, message)
       VALUES (?, ?, ?, ?)`
    )
    .run(requestId ?? null, recipient, subject, message);
  return Number(result.lastInsertRowid);
};

const getUserByEmail = (email) =>
  db
    .prepare('SELECT id, name, email, password_hash, verified, created_at FROM users WHERE email = ?')
    .get(email);

const createUser = ({ name, email, passwordHash }) => {
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
    .run(name, email, passwordHash);
  return Number(result.lastInsertRowid);
};

const updateUserPending = (id, { name, passwordHash }) => {
  db.prepare('UPDATE users SET name = ?, password_hash = ?, verified = 0 WHERE id = ?')
    .run(name, passwordHash, id);
};

const markUserVerified = (email) => {
  db.prepare('UPDATE users SET verified = 1 WHERE email = ?').run(email);
};

const replaceOtp = ({ email, codeHash, expiresAt }) => {
  db.prepare('UPDATE otp_codes SET consumed = 1 WHERE email = ? AND consumed = 0').run(email);
  const result = db
    .prepare('INSERT INTO otp_codes (email, code_hash, expires_at) VALUES (?, ?, ?)')
    .run(email, codeHash, expiresAt);
  return Number(result.lastInsertRowid);
};

const getActiveOtp = (email) =>
  db
    .prepare(
      `SELECT id, email, code_hash, attempts, consumed, expires_at
       FROM otp_codes WHERE email = ? AND consumed = 0 ORDER BY id DESC LIMIT 1`
    )
    .get(email);

const incrementOtpAttempts = (id) => {
  db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(id);
};

const consumeOtp = (id) => {
  db.prepare('UPDATE otp_codes SET consumed = 1 WHERE id = ?').run(id);
};

module.exports = {
  db,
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
};
