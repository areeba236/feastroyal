/* FeastRoyal — shared cart logic
   Guests: cart lives in localStorage ('fr_cart' = [{dishId, qty}]).
   Logged-in users: cart lives on the server, tied to their account,
   so it follows them across devices/sessions. */

function getGuestCart() {
  try {
    return JSON.parse(localStorage.getItem('fr_cart') || '[]');
  } catch (e) {
    return [];
  }
}

function saveGuestCart(items) {
  localStorage.setItem('fr_cart', JSON.stringify(items));
}

let __menuCache = null;
async function getMenu() {
  if (__menuCache) return __menuCache;
  const data = await apiFetch('/menu');
  __menuCache = data.dishes;
  return __menuCache;
}

async function enrichGuestCart() {
  const items = getGuestCart();
  const dishes = await getMenu();
  return items.map(it => {
    const d = dishes.find(x => x.id === it.dishId) || {};
    return {
      dishId: it.dishId,
      qty: it.qty,
      name: d.name || 'Unknown dish',
      price: d.price || 0,
      img: d.img || '',
      cat: d.cat || '',
    };
  });
}

async function getCartItems() {
  if (isLoggedIn()) {
    try {
      const data = await apiFetch('/cart');
      return data.items;
    } catch (e) {
      return [];
    }
  }
  return enrichGuestCart();
}

async function addToCart(dishId, qty = 1) {
  dishId = Number(dishId);
  if (isLoggedIn()) {
    await apiFetch('/cart', { method: 'POST', body: JSON.stringify({ dishId, qty }) });
  } else {
    const items = getGuestCart();
    const ex = items.find(i => i.dishId === dishId);
    if (ex) ex.qty += qty; else items.push({ dishId, qty });
    saveGuestCart(items);
  }
  await refreshCartBadge();
}

async function updateCartQty(dishId, qty) {
  dishId = Number(dishId);
  if (isLoggedIn()) {
    await apiFetch('/cart/' + dishId, { method: 'PUT', body: JSON.stringify({ qty }) });
  } else {
    let items = getGuestCart();
    if (qty <= 0) {
      items = items.filter(i => i.dishId !== dishId);
    } else {
      const ex = items.find(i => i.dishId === dishId);
      if (ex) ex.qty = qty;
    }
    saveGuestCart(items);
  }
  await refreshCartBadge();
}

async function removeFromCart(dishId) {
  dishId = Number(dishId);
  if (isLoggedIn()) {
    await apiFetch('/cart/' + dishId, { method: 'DELETE' });
  } else {
    saveGuestCart(getGuestCart().filter(i => i.dishId !== dishId));
  }
  await refreshCartBadge();
}

async function clearCartStorage() {
  if (isLoggedIn()) {
    await apiFetch('/cart', { method: 'DELETE' });
  } else {
    saveGuestCart([]);
  }
  await refreshCartBadge();
}

async function refreshCartBadge() {
  const items = await getCartItems();
  const total = items.reduce((a, b) => a + b.qty, 0);
  const badge = document.getElementById('cartBadge');
  if (badge) badge.textContent = total;
  return items;
}

// Called right after a guest logs in / registers, so anything they already
// added to their cart before signing in isn't lost.
async function mergeGuestCartIntoServer() {
  const guestItems = getGuestCart();
  if (guestItems.length === 0) return;
  try {
    await apiFetch('/cart/merge', { method: 'POST', body: JSON.stringify({ items: guestItems }) });
    saveGuestCart([]);
  } catch (e) {
    /* non-fatal — user keeps their guest cart if merge fails */
  }
}
