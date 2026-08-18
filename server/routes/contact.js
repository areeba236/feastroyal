const express = require('express');
const { loadDB, saveDB } = require('../lib/db');

const router = express.Router();

router.post('/', (req, res) => {
  const { name, email, message } = req.body || {};
  if (!name || !email || !message) {
    return res.status(400).json({ message: 'Please fill in all fields.' });
  }
  const db = loadDB();
  db.contactMessages.push({
    id: 'msg_' + Date.now(),
    name,
    email,
    message,
    createdAt: new Date().toISOString(),
  });
  saveDB(db);
  res.status(201).json({ message: 'Thanks! We received your message.' });
});

module.exports = router;
