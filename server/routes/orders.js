const express = require('express');
const { loadDB, saveDB } = require('../lib/db');
const { authRequired } = require('../lib/auth');

const router = express.Router();

const DELIVERY = 3;
const FREE_DELIVERY_THRESHOLD = 30;
const PROMO_CODES = { FEAST30: 0.30 };

router.post('/checkout', authRequired, (req, res) => {
  const db = loadDB();
  const items = db.carts[req.userId] || [];
  if (items.length === 0) return res.status(400).json({ message: 'Your cart is empty.' });

  // Always recompute prices from the server-side menu — never trust client totals.
  const enriched = items.map(it => {
    const dish = db.dishes.find(d => d.id === it.dishId);
    return { dishId: it.dishId, name: dish.name, price: dish.price, qty: it.qty };
  });

  const subtotal = enriched.reduce((a, b) => a + b.price * b.qty, 0);
  const { promoCode } = req.body || {};
  let discountRate = 0;
  if (promoCode && PROMO_CODES[String(promoCode).toUpperCase()]) {
    discountRate = PROMO_CODES[String(promoCode).toUpperCase()];
  }
  const discount = subtotal * discountRate;
  const delivery = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY;
  const total = subtotal - discount + delivery;

  const order = {
    id: 'ord_' + Date.now(),
    userId: req.userId,
    items: enriched,
    subtotal,
    discount,
    delivery,
    total,
    promoCode: discountRate ? String(promoCode).toUpperCase() : null,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  };

  db.orders.push(order);
  db.carts[req.userId] = [];
  saveDB(db);

  res.status(201).json({ order });
});

router.get('/', authRequired, (req, res) => {
  const db = loadDB();
  const orders = db.orders
    .filter(o => o.userId === req.userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ orders });
});

module.exports = router;
