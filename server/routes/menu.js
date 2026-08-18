const express = require('express');
const { loadDB } = require('../lib/db');

const router = express.Router();

router.get('/', (req, res) => {
  const db = loadDB();
  res.json({ dishes: db.dishes });
});

router.get('/:id', (req, res) => {
  const db = loadDB();
  const dish = db.dishes.find(d => d.id === Number(req.params.id));
  if (!dish) return res.status(404).json({ message: 'Dish not found' });
  res.json({ dish });
});

module.exports = router;
