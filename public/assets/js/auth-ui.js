/* FeastRoyal — shared navbar auth-state logic
   Swaps "Sign In / Register" for "Hi <Name> / My Orders / Logout"
   once someone is actually logged in. */

function logout() {
  localStorage.removeItem('fr_token');
  localStorage.removeItem('fr_user');
  window.location.href = 'index.html';
}

function renderAuthMenu() {
  const menu = document.getElementById('authMenu');
  const ctaBtn = document.querySelector('.btn-nav-cta');
  if (!menu) return;

  const user = currentUser();
  if (user && isLoggedIn()) {
    if (ctaBtn) {
      ctaBtn.innerHTML = `<i class="fas fa-user-circle" style="margin-right:6px;"></i>${(user.name || 'Account').split(' ')[0]} <i class="fas fa-chevron-down" style="font-size:10px;margin-left:4px;"></i>`;
    }
    menu.innerHTML = `
      <a href="orders.html" class="auth-menu-item"><i class="fas fa-receipt"></i> My Orders</a>
      <a href="#" class="auth-menu-item" onclick="logout();return false;"><i class="fas fa-sign-out-alt"></i> Logout</a>
    `;
  }
}

document.addEventListener('DOMContentLoaded', renderAuthMenu);
