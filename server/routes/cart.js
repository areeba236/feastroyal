const express = require('express');
const { loadDB, saveDB } = require('../lib/db');
const { authRequired } = require('../lib/auth');

const router = express.Router();

function enrichCart(db, items) {
  return items.map(it => {
    const dish = db.dishes.find(d => d.id === it.dishId);
    return {
      dishId: it.dishId,
      qty: it.qty,
      name: dish ? dish.name : 'Unknown dish',
      price: dish ? dish.price : 0,
      img: dish ? dish.img : '',
      cat: dish ? dish.cat : '',
    };
  });
}

router.get('/', authRequired, (req, res) => {
  const db = loadDB();
  const items = db.carts[req.userId] || [];
  res.json({ items: enrichCart(db, items) });
});

router.post('/', authRequired, (req, res) => {
  const { dishId, qty } = req.body || {};
  const db = loadDB();
  if (!db.dishes.find(d => d.id === Number(dishId))) {
    return res.status(404).json({ message: 'Dish not found' });
  }
  const items = db.carts[req.userId] || (db.carts[req.userId] = []);
  const existing = items.find(i => i.dishId === Number(dishId));
  if (existing) existing.qty += (qty || 1);
  else items.push({ dishId: Number(dishId), qty: qty || 1 });
  saveDB(db);
  res.json({ items: enrichCart(db, items) });
});

router.put('/:dishId', authRequired, (req, res) => {
  const dishId = Number(req.params.dishId);
  const { qty } = req.body || {};
  const db = loadDB();
  let items = db.carts[req.userId] || [];
  const existing = items.find(i => i.dishId === dishId);
  if (!existing) return res.status(404).json({ message: 'Item not in cart' });
  existing.qty = qty;
  if (existing.qty <= 0) items = items.filter(i => i.dishId !== dishId);
  db.carts[req.userId] = items;
  saveDB(db);
  res.json({ items: enrichCart(db, items) });
});

router.delete('/:dishId', authRequired, (req, res) => {
  const dishId = Number(req.params.dishId);
  const db = loadDB();
  db.carts[req.userId] = (db.carts[req.userId] || []).filter(i => i.dishId !== dishId);
  saveDB(db);
  res.json({ items: enrichCart(db, db.carts[req.userId]) });
});

router.delete('/', authRequired, (req, res) => {
  const db = loadDB();
  db.carts[req.userId] = [];
  saveDB(db);
  res.json({ items: [] });
});

// Merge a guest (localStorage) cart into the logged-in user's server cart.
// Called right after login/register succeeds.
router.post('/merge', authRequired, (req, res) => {
  const { items: guestItems } = req.body || {};
  const db = loadDB();
  const items = db.carts[req.userId] || (db.carts[req.userId] = []);
  (guestItems || []).forEach(gi => {
    const dishId = Number(gi.dishId);
    if (!db.dishes.find(d => d.id === dishId)) return;
    const existing = items.find(i => i.dishId === dishId);
    if (existing) existing.qty += gi.qty;
    else items.push({ dishId, qty: gi.qty });
  });
  saveDB(db);
  res.json({ items: enrichCart(db, items) });
});

module.exports = router;
