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

module.exports = { db, saveTripRequest };
