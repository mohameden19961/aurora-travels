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
  )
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

module.exports = {
  db,
  saveTripRequest,
  listTripRequests,
  listRecipientEmails,
  getTripRequest,
  updateTripRequest,
  deleteTripRequest,
  saveAdminEmail,
};
