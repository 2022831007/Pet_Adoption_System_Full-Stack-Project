/* ============================================================
   Admin dashboard logic — talks to the real backend via api.js
   Load order in admin-dashboard.html:
   <script src="api.js"></script>
   <script src="admin-script.js"></script>
   ============================================================ */

let pets = [];
let adopters = [];
let adoptions = [];
let vaccinations = [];

/* ---------------- Auth gate ---------------- */
function showAuthTab(tab) {
  const loginPane = document.getElementById('authLoginPane');
  const registerPane = document.getElementById('authRegisterPane');
  const loginTab = document.getElementById('tabLoginBtn');
  const registerTab = document.getElementById('tabRegisterBtn');
  document.getElementById('adminLoginError').style.display = 'none';
  document.getElementById('adminRegisterError').style.display = 'none';

  if (tab === 'register') {
    loginPane.style.display = 'none';
    registerPane.style.display = 'block';
    loginTab.classList.remove('active');
    registerTab.classList.add('active');
  } else {
    loginPane.style.display = 'block';
    registerPane.style.display = 'none';
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
  }
}

async function handleAdminLogin(e) {
  e.preventDefault();
  const username = document.getElementById('adminLoginUsername').value.trim();
  const password = document.getElementById('adminLoginPassword').value;
  const errorEl = document.getElementById('adminLoginError');
  errorEl.style.display = 'none';

  try {
    const result = await api.login({ username, password });
    if (result.user.role !== 'staff' && result.user.role !== 'manager') {
      errorEl.textContent = 'This account does not have staff/management access.';
      errorEl.style.display = 'block';
      return;
    }
    setToken(result.token);
    setCurrentUser(result.user);
    enterDashboard(result.user);
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
}

async function handleAdminRegister(e) {
  e.preventDefault();
  const errorEl = document.getElementById('adminRegisterError');
  errorEl.className = 'auth-msg';
  errorEl.style.display = 'none';

  const payload = {
    name: document.getElementById('aRegName').value.trim(),
    username: document.getElementById('aRegUsername').value.trim(),
    email: document.getElementById('aRegEmail').value.trim(),
    phone: document.getElementById('aRegPhone').value.trim(),
    role: document.getElementById('aRegRole').value,
    password: document.getElementById('aRegPassword').value,
  };
  const confirmPw = document.getElementById('aRegConfirm').value;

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
  if (payload.password !== confirmPw) {
    errorEl.textContent = 'Passwords do not match.';
    errorEl.style.display = 'block';
    return;
  }

  try {
    await api.register(payload);
    errorEl.className = 'auth-msg success';
    errorEl.textContent = '✅ Account created! Redirecting to login...';
    errorEl.style.display = 'block';

    setTimeout(() => {
      document.getElementById('adminRegisterForm').reset();
      showAuthTab('login');
      document.getElementById('adminLoginUsername').value = payload.username;
    }, 1400);
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.style.display = 'block';
  }
}

function enterDashboard(user) {
  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('dashboardApp').style.display = 'block';

  const banner = document.getElementById('roleBanner');
  const message = document.getElementById('roleMessage');
  const sidebarRole = document.getElementById('sidebarRole');

  if (user.role === 'manager') {
    message.textContent = `📊 Logged in as Management (${user.name})`;
    if (sidebarRole) sidebarRole.textContent = 'Management';
  } else {
    message.textContent = `🛠️ Logged in as Staff (${user.name})`;
    if (sidebarRole) sidebarRole.textContent = 'Staff';
  }
  banner.style.display = 'block';
  renderAll();
}

function adminLogout() {
  clearToken();
  document.getElementById('dashboardApp').style.display = 'none';
  document.getElementById('authScreen').style.display = 'flex';
  showAuthTab('login');
  document.getElementById('adminLoginForm').reset();
}

async function checkRole() {
  const user = getCurrentUser();
  const token = getToken();
  if (user && token) {
    try {
      await api.me();
      enterDashboard(user);
      return;
    } catch (_) {
      clearToken();
    }
  }
  document.getElementById('authScreen').style.display = 'flex';
  document.getElementById('dashboardApp').style.display = 'none';
}

/* ---------------- Navigation ---------------- */
document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('panel-' + btn.dataset.panel).classList.add('active');
    renderAll();
  });
});

function closeOverlay(id) { document.getElementById(id).classList.remove('open'); }
function petName(id) { const p = pets.find(x => x.id === id); return p ? p.name : '—'; }
function adopterName(id) { const a = adopters.find(x => x.id === id); return a ? a.name : '—'; }

/* ---------------- Load everything from the API ---------------- */
async function renderAll() {
  try {
    [pets, adopters, adoptions, vaccinations] = await Promise.all([
      api.getPets(),
      api.getAdopters(),
      api.getAdoptions(),
      api.getVaccinations(),
    ]);
  } catch (err) {
    alert('Failed to load data: ' + err.message);
    return;
  }
  renderOverview();
  renderPetsTable();
  renderAdoptersTable();
  renderAdoptionsTable();
  renderVaxTable();
  renderReports();
}

/* ---------------- Overview ---------------- */
async function renderOverview() {
  try {
    const dash = await api.getDashboard();
    document.getElementById('ovTotalPets').textContent = dash.totalPets;
    document.getElementById('ovAvailable').textContent = dash.available;
    document.getElementById('ovAdopted').textContent = dash.adopted;
    document.getElementById('ovAdopters').textContent = dash.totalAdopters;

    const body = document.getElementById('recentAdoptionsBody');
    body.innerHTML = dash.recentAdoptions.length ? dash.recentAdoptions.map(a => `
      <tr><td>${a.pet_name}</td><td>${a.adopter_name}</td><td>${a.adoption_date.slice(0, 10)}</td></tr>
    `).join('') : `<tr class="empty-row"><td colspan="3">No adoptions recorded yet.</td></tr>`;
  } catch (err) {
    console.error(err);
  }
}

/* ---------------- Pets ---------------- */
function populatePetTypeFilter() {
  const sel = document.getElementById('petTypeFilter');
  const current = sel.value;
  sel.innerHTML = '<option value="">All types</option>' +
    [...new Set(pets.map(p => p.type))].map(t => `<option value="${t}">${t}</option>`).join('');
  sel.value = current;
}
function populatePetBreedFilter() {
  const sel = document.getElementById('petBreedFilter');
  const current = sel.value;
  sel.innerHTML = '<option value="">All breeds</option>' +
    [...new Set(pets.map(p => p.breed))].sort().map(b => `<option value="${b}">${b}</option>`).join('');
  sel.value = current;
}

function renderPetsTable() {
  populatePetTypeFilter();
  populatePetBreedFilter();
  const search = document.getElementById('petSearch').value.toLowerCase();
  const type = document.getElementById('petTypeFilter').value;
  const breed = document.getElementById('petBreedFilter').value;
  const status = document.getElementById('petStatusFilter').value;
  const body = document.getElementById('petsTableBody');

  const filtered = pets.filter(p =>
    (p.name.toLowerCase().includes(search) || p.breed.toLowerCase().includes(search)) &&
    (!type || p.type === type) && (!breed || p.breed === breed) && (!status || p.status === status)
  );

  body.innerHTML = filtered.length ? filtered.map(p => `
    <tr>
      <td>${p.id}</td><td>${p.name}</td><td>${p.type}</td><td>${p.breed}</td><td>${p.age}</td><td>${p.gender}</td>
      <td><span class="pill ${p.status === 'Available' ? 'pill-available' : 'pill-adopted'}">${p.status}</span></td>
      <td class="row-actions">
        <button class="btn btn-ghost btn-xs" onclick="openPetModal(${p.id})">Edit</button>
        <button class="btn btn-danger btn-xs" onclick="deletePet(${p.id})">Delete</button>
      </td>
    </tr>`).join('') : `<tr class="empty-row"><td colspan="8">No pets found.</td></tr>`;
}

function openPetModal(id) {
  document.getElementById('petForm').reset();
  document.getElementById('petId').value = '';
  document.getElementById('petModalTitle').textContent = id ? 'Edit pet' : 'Add pet';
  if (id) {
    const p = pets.find(x => x.id === id);
    document.getElementById('petId').value = p.id;
    document.getElementById('petName').value = p.name;
    document.getElementById('petType').value = p.type;
    document.getElementById('petBreed').value = p.breed;
    document.getElementById('petAge').value = p.age;
    document.getElementById('petGender').value = p.gender;
    document.getElementById('petStatus').value = p.status;
  }
  document.getElementById('petOverlay').classList.add('open');
}

async function savePet(e) {
  e.preventDefault();
  const id = document.getElementById('petId').value;
  const data = {
    name: document.getElementById('petName').value.trim(),
    type: document.getElementById('petType').value.trim(),
    breed: document.getElementById('petBreed').value.trim(),
    age: Number(document.getElementById('petAge').value),
    gender: document.getElementById('petGender').value,
    status: document.getElementById('petStatus').value,
  };
  try {
    if (id) {
      await api.updatePet(id, data);
    } else {
      await api.createPet(data);
    }
    closeOverlay('petOverlay');
    renderAll();
  } catch (err) {
    alert('Could not save pet: ' + err.message);
  }
}

async function deletePet(id) {
  if (!confirm('Delete this pet record? This cannot be undone.')) return;
  try {
    await api.deletePet(id);
    renderAll();
  } catch (err) {
    alert('Could not delete pet: ' + err.message);
  }
}

/* ---------------- Adopters ---------------- */
function renderAdoptersTable() {
  const search = document.getElementById('adopterSearch').value.toLowerCase();
  const body = document.getElementById('adoptersTableBody');
  const filtered = adopters.filter(a =>
    a.name.toLowerCase().includes(search) || a.phone.includes(search) || a.email.toLowerCase().includes(search)
  );
  body.innerHTML = filtered.length ? filtered.map(a => `
    <tr>
      <td>${a.id}</td><td>${a.name}</td><td>${a.phone}</td><td>${a.email}</td><td>${a.address}</td>
      <td class="row-actions">
        <button class="btn btn-ghost btn-xs" onclick="openAdopterModal(${a.id})">Edit</button>
        <button class="btn btn-danger btn-xs" onclick="deleteAdopter(${a.id})">Delete</button>
      </td>
    </tr>`).join('') : `<tr class="empty-row"><td colspan="6">No adopters found.</td></tr>`;
}

function openAdopterModal(id) {
  document.getElementById('adopterForm').reset();
  document.getElementById('adopterId').value = '';
  document.getElementById('adopterModalTitle').textContent = id ? 'Edit adopter' : 'Register adopter';
  if (id) {
    const a = adopters.find(x => x.id === id);
    document.getElementById('adopterId').value = a.id;
    document.getElementById('adopterName').value = a.name;
    document.getElementById('adopterPhone').value = a.phone;
    document.getElementById('adopterEmail').value = a.email;
    document.getElementById('adopterAddress').value = a.address;
  }
  document.getElementById('adopterOverlay').classList.add('open');
}

async function saveAdopter(e) {
  e.preventDefault();
  const id = document.getElementById('adopterId').value;
  const data = {
    name: document.getElementById('adopterName').value.trim(),
    phone: document.getElementById('adopterPhone').value.trim(),
    email: document.getElementById('adopterEmail').value.trim(),
    address: document.getElementById('adopterAddress').value.trim(),
  };
  try {
    if (id) {
      await api.updateAdopter(id, data);
    } else {
      await api.createAdopter(data);
    }
    closeOverlay('adopterOverlay');
    renderAll();
  } catch (err) {
    alert('Could not save adopter: ' + err.message);
  }
}

async function deleteAdopter(id) {
  if (!confirm('Delete this adopter record?')) return;
  try {
    await api.deleteAdopter(id);
    renderAll();
  } catch (err) {
    alert('Could not delete adopter: ' + err.message);
  }
}

/* ---------------- Adoptions ---------------- */
function renderAdoptionsTable() {
  const body = document.getElementById('adoptionsTableBody');
  body.innerHTML = adoptions.length ? adoptions.map(a => `
    <tr>
      <td>${a.id}</td><td>${a.pet_name}</td><td>${a.adopter_name}</td><td>${a.adoption_date.slice(0, 10)}</td>
      <td class="row-actions"><button class="btn btn-danger btn-xs" onclick="deleteAdoption(${a.id})">Cancel</button></td>
    </tr>`).join('') : `<tr class="empty-row"><td colspan="5">No adoptions recorded.</td></tr>`;
}

function openAdoptionModal() {
  const petSel = document.getElementById('adoptionPet');
  const adopterSel = document.getElementById('adoptionAdopter');
  const available = pets.filter(p => p.status === 'Available');
  petSel.innerHTML = available.length
    ? available.map(p => `<option value="${p.id}">${p.name} (${p.breed})</option>`).join('')
    : `<option value="">No available pets</option>`;
  adopterSel.innerHTML = adopters.length
    ? adopters.map(a => `<option value="${a.id}">${a.name}</option>`).join('')
    : `<option value="">No adopters registered</option>`;
  document.getElementById('adoptionDate').value = new Date().toISOString().slice(0, 10);
  document.getElementById('adoptionOverlay').classList.add('open');
}

async function saveAdoption(e) {
  e.preventDefault();
  const petId = Number(document.getElementById('adoptionPet').value);
  const adopterId = Number(document.getElementById('adoptionAdopter').value);
  const adoptionDate = document.getElementById('adoptionDate').value;
  if (!petId || !adopterId) { alert('Add at least one pet and one adopter first.'); return; }

  try {
    await api.createAdoption({ petId, adopterId, adoptionDate });
    closeOverlay('adoptionOverlay');
    renderAll();
  } catch (err) {
    alert('Could not record adoption: ' + err.message);
  }
}

async function deleteAdoption(id) {
  if (!confirm('Cancel this adoption record? The pet will be marked Available again.')) return;
  try {
    await api.deleteAdoption(id);
    renderAll();
  } catch (err) {
    alert('Could not cancel adoption: ' + err.message);
  }
}

/* ---------------- Vaccinations ---------------- */
function renderVaxTable() {
  const body = document.getElementById('vaxTableBody');
  body.innerHTML = vaccinations.length ? vaccinations.map(v => `
    <tr>
      <td>${v.id}</td><td>${v.pet_name}</td><td>${v.vaccine_name}</td>
      <td>${(v.date_administered || '').toString().slice(0, 10)}</td>
      <td>${(v.next_due_date || '').toString().slice(0, 10)}</td>
      <td class="row-actions"><button class="btn btn-danger btn-xs" onclick="deleteVax(${v.id})">Delete</button></td>
    </tr>`).join('') : `<tr class="empty-row"><td colspan="6">No vaccination records.</td></tr>`;
}

function openVaxModal() {
  const sel = document.getElementById('vaxPet');
  sel.innerHTML = pets.map(p => `<option value="${p.id}">${p.name} (${p.breed})</option>`).join('');
  document.getElementById('vaxForm').reset();
  document.getElementById('vaxOverlay').classList.add('open');
}

async function saveVax(e) {
  e.preventDefault();
  const payload = {
    petId: Number(document.getElementById('vaxPet').value),
    vaccineName: document.getElementById('vaxName').value.trim(),
    dateAdministered: document.getElementById('vaxDate').value,
    nextDueDate: document.getElementById('vaxNext').value,
  };
  try {
    await api.createVaccination(payload);
    closeOverlay('vaxOverlay');
    renderAll();
  } catch (err) {
    alert('Could not save vaccination: ' + err.message);
  }
}

async function deleteVax(id) {
  if (!confirm('Delete this vaccination record?')) return;
  try {
    await api.deleteVaccination(id);
    renderAll();
  } catch (err) {
    alert('Could not delete vaccination: ' + err.message);
  }
}

/* ---------------- Reports ---------------- */
async function renderReports() {
  try {
    const [available, adopted] = await Promise.all([
      api.getAvailableReport(),
      api.getAdoptedReport(),
    ]);

    const availableBody = document.getElementById('reportAvailableBody');
    availableBody.innerHTML = available.length ? available.map(p => `
      <tr><td>${p.name}</td><td>${p.type}</td><td>${p.breed}</td><td>${p.age}</td></tr>
    `).join('') : `<tr class="empty-row"><td colspan="4">No pets currently available.</td></tr>`;

    const adoptedBody = document.getElementById('reportAdoptedBody');
    adoptedBody.innerHTML = adopted.length ? adopted.map(p => `
      <tr><td>${p.name}</td><td>${p.type}</td><td>${p.breed}</td><td>${p.adopter_name}</td><td>${p.adoption_date.slice(0, 10)}</td></tr>
    `).join('') : `<tr class="empty-row"><td colspan="5">No pets adopted yet.</td></tr>`;
  } catch (err) {
    console.error(err);
  }
}

/* ---------------- Bind filters ---------------- */
['petSearch', 'petTypeFilter', 'petBreedFilter', 'petStatusFilter'].forEach(id => {
  document.getElementById(id).addEventListener('input', renderPetsTable);
  document.getElementById(id).addEventListener('change', renderPetsTable);
});
document.getElementById('adopterSearch').addEventListener('input', renderAdoptersTable);

/* ---------------- Init ---------------- */
checkRole();
