/* ============================================================
   Public site logic — talks to the real backend via api.js
   Load order in index.html:
   <script src="api.js"></script>
   <script src="script.js"></script>
   ============================================================ */

let allPets = [];
let selectedPetForAdoption = null;
let selectedRegisterRole = '';

document.addEventListener('DOMContentLoaded', () => {
  loadPets();
  updateNavForLoggedInUser();
});

function updateNavForLoggedInUser() {
  const user = getCurrentUser();
  if (user) {
    const loginLink = document.querySelector('nav a[onclick*="showLoginModal"]');
    if (loginLink) {
      loginLink.textContent = `👤 ${user.name} (Logout)`;
      loginLink.setAttribute('onclick', 'handleLogout(); return false;');
    }
  }
}

function handleLogout() {
  clearToken();
  window.location.href = 'index.html';
}

function scrollToBrowse() {
  document.getElementById('browse').scrollIntoView({ behavior: 'smooth' });
}

/* ---------------- Load & render pets ---------------- */
async function loadPets() {
  const grid = document.getElementById('petGrid');
  grid.innerHTML = `<div class="empty">Loading pets…</div>`;
  try {
    allPets = await api.getPets();
    updateHeroStats();
    populateFilterOptions();
    renderPetGrid();
  } catch (err) {
    grid.innerHTML = `<div class="empty">Could not load pets — ${err.message}</div>`;
  }
}

function updateHeroStats() {
  const available = allPets.filter(p => p.status === 'Available').length;
  const adopted = allPets.filter(p => p.status === 'Adopted').length;
  document.getElementById('statAvailable').textContent = available;
  document.getElementById('statAdopted').textContent = adopted;
  document.getElementById('statTotal').textContent = allPets.length;
}

function populateFilterOptions() {
  const typeSel = document.getElementById('typeFilter');
  const breedSel = document.getElementById('breedFilter');
  const types = [...new Set(allPets.map(p => p.type))];
  const breeds = [...new Set(allPets.map(p => p.breed))].sort();

  typeSel.innerHTML = '<option value="">All types</option>' +
    types.map(t => `<option value="${t}">${t}</option>`).join('');
  breedSel.innerHTML = '<option value="">All breeds</option>' +
    breeds.map(b => `<option value="${b}">${b}</option>`).join('');
}

function renderPetGrid() {
  const search = document.getElementById('searchBox').value.toLowerCase();
  const type = document.getElementById('typeFilter').value;
  const breed = document.getElementById('breedFilter').value;
  const status = document.getElementById('statusFilter').value;

  const filtered = allPets.filter(p =>
    (p.name.toLowerCase().includes(search) || p.breed.toLowerCase().includes(search)) &&
    (!type || p.type === type) &&
    (!breed || p.breed === breed) &&
    (!status || p.status === status)
  );

  const grid = document.getElementById('petGrid');
  grid.innerHTML = filtered.length ? filtered.map(p => `
    <div class="pet-card">
      <div class="pet-photo">${petEmoji(p.type)}</div>
      <div class="pet-body">
        <span class="status-pill ${p.status === 'Available' ? 'status-available' : 'status-adopted'}">${p.status}</span>
        <h3>${p.name}</h3>
        <div class="pet-meta">${p.breed} · ${p.type} · ${p.age} yr · ${p.gender}</div>
        <button class="btn btn-primary" onclick="openModal(${p.id})">View & Adopt</button>
      </div>
    </div>
  `).join('') : `<div class="empty">No pets match your search.</div>`;
}

function petEmoji(type) {
  const map = { Dog: '🐶', Cat: '🐱', Rabbit: '🐰' };
  return map[type] || '🐾';
}

['searchBox', 'typeFilter', 'breedFilter', 'statusFilter'].forEach(id => {
  document.getElementById(id)?.addEventListener('input', renderPetGrid);
  document.getElementById(id)?.addEventListener('change', renderPetGrid);
});

/* ---------------- Pet detail + adopt modal ---------------- */
async function openModal(petId) {
  const overlay = document.getElementById('overlay');
  const content = document.getElementById('modalContent');
  content.innerHTML = `<p>Loading…</p>`;
  overlay.classList.add('open');

  try {
    const pet = await api.getPet(petId);
    selectedPetForAdoption = pet;

    const vaxHtml = pet.vaccinations && pet.vaccinations.length
      ? pet.vaccinations.map(v => `
          <div class="vax-item">💉 ${v.vaccine_name} — given ${v.date_administered}, next due ${v.next_due_date}</div>
        `).join('')
      : `<div class="vax-item">No vaccination records yet.</div>`;

    const user = getCurrentUser();
    const isLoggedInAdopter = user && user.role === 'adopter';

    content.innerHTML = `
      <div class="modal-photo">${petEmoji(pet.type)}</div>
      <h2>${pet.name}</h2>
      <div class="modal-meta">${pet.breed} · ${pet.type}</div>
      <div class="info-row"><span>Age</span><span>${pet.age} years</span></div>
      <div class="info-row"><span>Gender</span><span>${pet.gender}</span></div>
      <div class="info-row"><span>Status</span><span>${pet.status}</span></div>
      <div class="vax-list">
        <h4>Vaccination records</h4>
        ${vaxHtml}
      </div>

      ${pet.status === 'Adopted' ? `
        <p style="margin-top:16px;color:#8a8378;">This pet has already been adopted.</p>
      ` : isLoggedInAdopter ? `
        <form class="request-form" onsubmit="submitAdoption(event)">
          <p style="font-size:13px;color:#6B655D;margin:0;">
            Adopting as <strong>${user.name}</strong> (${user.email}).
          </p>
          <button type="submit" class="btn btn-primary">Confirm Adopt ${pet.name}</button>
          <div class="confirm-msg" id="adoptConfirm"></div>
        </form>
      ` : `
        <form class="request-form" onsubmit="submitAdoption(event)">
          <label>Full Name</label>
          <input type="text" id="adoptName" required>
          <label>Phone</label>
          <input type="text" id="adoptPhone" required>
          <label>Email</label>
          <input type="email" id="adoptEmail" required>
          <label>Address</label>
          <input type="text" id="adoptAddress" required>
          <button type="submit" class="btn btn-primary">Adopt ${pet.name}</button>
          <div class="confirm-msg" id="adoptConfirm"></div>
          <p style="font-size:12px;color:#8a8378;margin:4px 0 0;">
            Already have an account? <a href="#" onclick="closeModal();showLoginModal();return false;" style="color:var(--forest);font-weight:600;">Log in</a> first so this adoption is saved to your profile.
          </p>
        </form>
      `}
    `;
  } catch (err) {
    content.innerHTML = `<p>Could not load this pet — ${err.message}</p>`;
  }
}

function closeModal() {
  document.getElementById('overlay').classList.remove('open');
  selectedPetForAdoption = null;
}
document.getElementById('overlay')?.addEventListener('click', (e) => {
  if (e.target.id === 'overlay') closeModal();
});

async function submitAdoption(e) {
  e.preventDefault();
  const confirmEl = document.getElementById('adoptConfirm');
  const user = getCurrentUser();
  const isLoggedInAdopter = user && user.role === 'adopter';

  try {
    let adopter;
    let adopterDisplayName;

    if (isLoggedInAdopter) {
      // Reuse (or auto-create once) the adopter record tied to this user's account —
      // never creates a duplicate on repeat adoptions.
      adopter = await api.getMyAdopter();
      adopterDisplayName = user.name;
    } else {
      const name = document.getElementById('adoptName').value;
      const phone = document.getElementById('adoptPhone').value;
      const email = document.getElementById('adoptEmail').value;
      const address = document.getElementById('adoptAddress').value;
      adopter = await api.createAdopter({ name, phone, email, address });
      adopterDisplayName = name;
    }

    await api.createAdoption({
      petId: selectedPetForAdoption.id,
      adopterId: adopter.id,
      adoptionDate: new Date().toISOString().slice(0, 10),
    });

    confirmEl.textContent = `✅ ${adopterDisplayName} has adopted ${selectedPetForAdoption.name}!`;
    confirmEl.classList.add('show');

    await loadPets();
    setTimeout(closeModal, 1500);
  } catch (err) {
    confirmEl.textContent = `❌ ${err.message}`;
    confirmEl.classList.add('show');
  }
}

/* ---------------- Login modal ---------------- */
function showLoginModal() {
  document.getElementById('loginOverlay').classList.add('open');
  document.getElementById('loginFormContainer').style.display = 'none';
  document.getElementById('loginError').style.display = 'none';
}
function closeLoginModal() {
  document.getElementById('loginOverlay').classList.remove('open');
}
function loginAs(role) {
  selectedRegisterRole = role;
  document.getElementById('loginFormContainer').style.display = 'block';
}

async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errorEl = document.getElementById('loginError');
  errorEl.style.display = 'none';

  try {
    const result = await api.login({ username, password });
    setToken(result.token);
    setCurrentUser(result.user);
    closeLoginModal();

    if (result.user.role === 'staff' || result.user.role === 'manager') {
      window.location.href = 'admin-dashboard.html';
    } else {
      updateNavForLoggedInUser();
      alert(`Welcome back, ${result.user.name}!`);
    }
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
}

/* ---------------- Register modal ---------------- */
function showRegisterModal() {
  document.getElementById('registerOverlay').classList.add('open');
  document.getElementById('registerError').style.display = 'none';
}
function closeRegisterModal() {
  document.getElementById('registerOverlay').classList.remove('open');
}

async function handleRegister(e) {
  e.preventDefault();
  const errorEl = document.getElementById('registerError');
  errorEl.style.display = 'none';

  const payload = {
    name: document.getElementById('regFullName').value.trim(),
    username: document.getElementById('regUsername').value.trim(),
    email: document.getElementById('regEmail').value.trim(),
    phone: document.getElementById('regPhone').value.trim(),
    address: document.getElementById('regAddress').value.trim(),
    role: document.getElementById('regRole').value,
    password: document.getElementById('regPassword').value,
  };
  const confirmPassword = document.getElementById('regConfirmPassword').value;

  if (!payload.role) {
    errorEl.textContent = 'Please select a role.';
    errorEl.style.display = 'block';
    return;
  }
  if (payload.password.length < 6) {
    errorEl.textContent = 'Password must be at least 6 characters.';
    errorEl.style.display = 'block';
    return;
  }
  if (payload.password !== confirmPassword) {
    errorEl.textContent = 'Passwords do not match.';
    errorEl.style.display = 'block';
    return;
  }

  try {
    await api.register(payload);
    closeRegisterModal();
    showLoginModal();
    document.getElementById('loginUsername').value = payload.username;
    loginAs(payload.role);
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
}
