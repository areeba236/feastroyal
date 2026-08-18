const express = require('express');
const bcrypt = require('bcryptjs');
const { loadDB, saveDB } = require('../lib/db');
const { signToken, authRequired } = require('../lib/auth');

const router = express.Router();

function publicUser(u) {
  return { id: u.id, name: u.name, email: u.email, phone: u.phone };
}

router.post('/register', (req, res) => {
  const { firstName, lastName, email, phone, password } = req.body || {};

  if (!firstName || !lastName) return res.status(400).json({ message: 'Please enter your full name.' });
  if (!email) return res.status(400).json({ message: 'Please enter a valid email address.' });
  if (!phone) return res.status(400).json({ message: 'Please enter your phone number.' });
  if (!password || password.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters.' });

  const db = loadDB();
  if (db.users.find(u => u.email.toLowerCase() === String(email).toLowerCase())) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  const user = {
    id: 'u_' + Date.now(),
    name: `${firstName} ${lastName}`.trim(),
    email,
    phone,
    passwordHash: bcrypt.hashSync(password, 10),
    createdAt: new Date().toISOString(),
  };

  db.users.push(user);
  db.carts[user.id] = [];
  saveDB(db);

  const token = signToken(user);
  res.status(201).json({ token, user: publicUser(user) });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: 'Please fill in both fields.' });

  const db = loadDB();
  const user = db.users.find(u => u.email.toLowerCase() === String(email).toLowerCase());

  if (!user || !bcrypt.compareSync(password, user.passwordHash)) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const token = signToken(user);
  res.json({ token, user: publicUser(user) });
});

router.get('/me', authRequired, (req, res) => {
  const db = loadDB();
  const user = db.users.find(u => u.id === req.userId);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user: publicUser(user) });
});

module.exports = router;
