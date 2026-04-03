/**
 * admin.js — Admin Panel Logic
 * Handles Firebase Auth, CRUD operations, modal, sidebar, and toast notifications
 */

'use strict';

// ─── State ───
let currentEditId   = null;
let currentEditType = null;
let currentSkillType = 'technical';
let cachedData = { academics:[], skills:[], projects:[] };
let toastTimer = null;

// ─── DOM Helpers ───
const $ = (id) => document.getElementById(id);
const val  = (id) => { const el=$(id); return el ? el.value.trim() : ''; };
const setVal = (id, v) => { const el=$(id); if(el) el.value = v||''; };

// ═══════════════════════════════════════════════════════════
//  TOAST NOTIFICATION
// ═══════════════════════════════════════════════════════════
function showToast(msg, type='success') {
  const toast = $('admin-toast');
  $('toast-icon').textContent  = type === 'success' ? '✅' : '❌';
  $('toast-msg').textContent   = msg;
  toast.className = `admin-toast ${type} show`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.classList.remove('show'); }, 3200);
}

// ═══════════════════════════════════════════════════════════
//  AUTH
// ═══════════════════════════════════════════════════════════
function handleLogin(e) {
  e.preventDefault();
  if (!window.auth) {
    showErrMsg('Firebase is not configured. Please edit firebase.js first.');
    return;
  }
  const email = val('login-email');
  const pass  = val('login-password');
  const btn   = $('login-btn');
  const errEl = $('login-error');

  btn.textContent = 'Signing in…';
  btn.disabled = true;
  errEl.style.display = 'none';

  auth.signInWithEmailAndPassword(email, pass)
    .catch(err => {
      errEl.textContent = getFriendlyAuthError(err.code);
      errEl.style.display = 'block';
      btn.textContent = 'Sign In →';
      btn.disabled = false;
    });
}

function handleLogout() {
  if (!window.auth) return;
  auth.signOut();
}

function getFriendlyAuthError(code) {
  const map = {
    'auth/user-not-found':    'No account found with this email.',
    'auth/wrong-password':    'Incorrect password. Please try again.',
    'auth/invalid-email':     'Please enter a valid email address.',
    'auth/too-many-requests': 'Too many failed attempts. Try again later.',
    'auth/network-request-failed': 'Network error. Check your connection.',
  };
  return map[code] || 'Login failed. Please try again.';
}

function showErrMsg(msg) {
  const errEl = $('login-error');
  if (errEl) { errEl.textContent = msg; errEl.style.display = 'block'; }
}

// ═══════════════════════════════════════════════════════════
//  NAVIGATION
// ═══════════════════════════════════════════════════════════
window.switchPage = function(page) {
  document.querySelectorAll('.admin-page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.admin-nav-item').forEach(b => b.classList.remove('active'));
  const pageEl = $('page-' + page);
  if (pageEl) pageEl.classList.add('active');
  const btnEl = document.querySelector(`[data-page="${page}"]`);
  if (btnEl) btnEl.classList.add('active');
  // Auto-close sidebar on mobile
  if (window.innerWidth < 900) $('admin-sidebar').classList.remove('open');
};

window.toggleSidebar = function() {
  $('admin-sidebar').classList.toggle('open');
};

// ═══════════════════════════════════════════════════════════
//  LOAD DATA (on auth state change)
// ═══════════════════════════════════════════════════════════
function loadAllData() {
  if (!window.db) return;

  // Profile
  db.collection('profile').doc('main').get()
    .then(s => { if(s.exists) { setVal('pf-name', s.data().name); setVal('pf-role', s.data().role); } })
    .catch(() => {});

  // Personal
  db.collection('personal').doc('main').get()
    .then(s => {
      if (s.exists) {
        const d = s.data();
        setVal('pe-fullname', d.fullName); setVal('pe-dob', d.dob);
        setVal('pe-location', d.location); setVal('pe-languages', d.languages);
        setVal('pe-objective', d.objective);
      }
    }).catch(() => {});

  // Resume
  db.collection('resume').doc('main').get()
    .then(s => { if(s.exists) setVal('rv-url', s.data().url); }).catch(() => {});

  // Contact
  db.collection('contact').doc('main').get()
    .then(s => {
      if (s.exists) {
        const d = s.data();
        setVal('ct-email', d.email); setVal('ct-phone', d.phone);
        setVal('ct-linkedin', d.linkedin); setVal('ct-github', d.github);
      }
    }).catch(() => {});

  // Real-time lists — sort client-side to avoid needing Firestore composite indexes
  db.collection('academics').onSnapshot(s => {
    cachedData.academics = s.docs.map(d => ({ id:d.id, ...d.data() }))
      .sort((a,b) => (a.order||0)-(b.order||0));
    renderAcademicsList();
  }, err => console.warn('[academics]', err.message));

  db.collection('skills').onSnapshot(s => {
    cachedData.skills = s.docs.map(d => ({ id:d.id, ...d.data() }));
    renderSkillsLists();
  }, err => console.warn('[skills]', err.message));

  db.collection('projects').onSnapshot(s => {
    cachedData.projects = s.docs.map(d => ({ id:d.id, ...d.data() }))
      .sort((a,b) => (a.order||0)-(b.order||0));
    renderProjectsList();
  }, err => console.warn('[projects]', err.message));
}

// ═══════════════════════════════════════════════════════════
//  RENDER ADMIN LISTS
// ═══════════════════════════════════════════════════════════
function renderAcademicsList() {
  const el = $('academics-admin-list');
  if (!el) return;
  if (!cachedData.academics.length) { el.innerHTML = '<p style="color:var(--text-muted);font-size:.85rem;">No records yet.</p>'; return; }
  el.innerHTML = cachedData.academics.map(a => `
    <div class="admin-list-item">
      <div class="admin-list-item-info">
        <p class="admin-list-item-title">${a.level}</p>
        <p class="admin-list-item-sub">${a.school} · ${a.percentage} · ${a.year}</p>
      </div>
      <div class="admin-list-item-actions">
        <button class="btn-edit"   onclick="openModal('academic','${a.id}')">✏️ Edit</button>
        <button class="btn-danger" onclick="deleteItem('academics','${a.id}')">🗑 Delete</button>
      </div>
    </div>`).join('');
}

function renderSkillsLists() {
  const tech = cachedData.skills.filter(s=>s.type==='technical').sort((a,b)=>(a.order||0)-(b.order||0));
  const soft = cachedData.skills.filter(s=>s.type==='soft').sort((a,b)=>(a.order||0)-(b.order||0));

  const listHTML = (arr) => !arr.length
    ? '<p style="color:var(--text-muted);font-size:.85rem;">No skills yet.</p>'
    : arr.map(s => `
      <div class="admin-list-item">
        <div class="admin-list-item-info">
          <p class="admin-list-item-title">${s.name}</p>
          <p class="admin-list-item-sub">${s.percentage}% proficiency</p>
        </div>
        <div class="admin-list-item-actions">
          <button class="btn-edit"   onclick="openModal('skill','${s.id}','${s.type}')">✏️ Edit</button>
          <button class="btn-danger" onclick="deleteItem('skills','${s.id}')">🗑 Delete</button>
        </div>
      </div>`).join('');

  const techEl = $('tech-skills-admin-list');
  const softEl = $('soft-skills-admin-list');
  if (techEl) techEl.innerHTML = listHTML(tech);
  if (softEl) softEl.innerHTML = listHTML(soft);
}

function renderProjectsList() {
  const el = $('projects-admin-list');
  if (!el) return;
  if (!cachedData.projects.length) { el.innerHTML = '<p style="color:var(--text-muted);font-size:.85rem;">No projects yet.</p>'; return; }
  el.innerHTML = cachedData.projects.map(p => `
    <div class="admin-list-item">
      <div class="admin-list-item-info">
        <p class="admin-list-item-title">${p.title}</p>
        <p class="admin-list-item-sub" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:360px;">${p.description}</p>
      </div>
      <div class="admin-list-item-actions">
        <button class="btn-edit"   onclick="openModal('project','${p.id}')">✏️ Edit</button>
        <button class="btn-danger" onclick="deleteItem('projects','${p.id}')">🗑 Delete</button>
      </div>
    </div>`).join('');
}

// ═══════════════════════════════════════════════════════════
//  SAVE (simple docs)
// ═══════════════════════════════════════════════════════════
window.saveProfile = async function(e) {
  e.preventDefault();
  if (!dbReady()) return;
  const btn = $('pf-save-btn');
  try {
    btn.disabled = true; btn.textContent = 'Saving…';
    await db.collection('profile').doc('main').set({
      name: val('pf-name'), role: val('pf-role')
    }, { merge:true });
    showToast('Profile saved successfully!');
  } catch(err) {
    showToast('Error: ' + err.message, 'error');
  } finally { btn.disabled = false; btn.textContent = '💾 Save Profile'; }
};

window.savePersonal = async function(e) {
  e.preventDefault();
  if (!dbReady()) return;
  const btn = $('pe-save-btn');
  try {
    btn.disabled = true; btn.textContent = 'Saving…';
    await db.collection('personal').doc('main').set({
      fullName:  val('pe-fullname'),
      dob:       val('pe-dob'),
      location:  val('pe-location'),
      languages: val('pe-languages'),
      objective: val('pe-objective'),
    }, { merge:true });
    showToast('Personal details saved!');
  } catch(err) {
    showToast('Error: ' + err.message, 'error');
  } finally { btn.disabled = false; btn.textContent = '💾 Save Personal Details'; }
};

window.saveResume = async function(e) {
  e.preventDefault();
  if (!dbReady()) return;
  const btn = $('rv-save-btn');
  try {
    btn.disabled = true; btn.textContent = 'Saving…';
    await db.collection('resume').doc('main').set({ url: val('rv-url') }, { merge:true });
    showToast('Resume link saved!');
  } catch(err) {
    showToast('Error: ' + err.message, 'error');
  } finally { btn.disabled = false; btn.textContent = '💾 Save Resume Link'; }
};

window.saveContact = async function(e) {
  e.preventDefault();
  if (!dbReady()) return;
  const btn = $('ct-save-btn');
  try {
    btn.disabled = true; btn.textContent = 'Saving…';
    await db.collection('contact').doc('main').set({
      email:    val('ct-email'),
      phone:    val('ct-phone'),
      linkedin: val('ct-linkedin'),
      github:   val('ct-github'),
    }, { merge:true });
    showToast('Contact info saved!');
  } catch(err) {
    showToast('Error: ' + err.message, 'error');
  } finally { btn.disabled = false; btn.textContent = '💾 Save Contact Info'; }
};

// ═══════════════════════════════════════════════════════════
//  MODAL
// ═══════════════════════════════════════════════════════════
window.openModal = function(type, id=null, skillType='technical') {
  currentEditId    = id;
  currentEditType  = type;
  currentSkillType = skillType;

  const overlay = $('modal-overlay');
  const title   = $('modal-title');
  const body    = $('modal-body');

  if (type === 'academic') {
    title.textContent = id ? 'Edit Academic Record' : 'Add Academic Record';
    const rec = id ? cachedData.academics.find(a=>a.id===id) : null;
    body.innerHTML = `
      <div class="form-group"><label class="form-label">Level / Degree</label>
        <input type="text" id="m-level" class="form-input" placeholder="10th Board (SSLC)" value="${rec?.level||''}" /></div>
      <div class="form-group"><label class="form-label">School / College / University</label>
        <input type="text" id="m-school" class="form-input" placeholder="School Name" value="${rec?.school||''}" /></div>
      <div class="form-group"><label class="form-label">Percentage / Grade / Status</label>
        <input type="text" id="m-pct" class="form-input" placeholder="85% or Currently Pursuing" value="${rec?.percentage||''}" /></div>
      <div class="form-group"><label class="form-label">Year</label>
        <input type="text" id="m-year" class="form-input" placeholder="2024" value="${rec?.year||''}" /></div>
      <div class="form-group"><label class="form-label">Display Order</label>
        <input type="number" id="m-order" class="form-input" placeholder="1" value="${rec?.order||cachedData.academics.length+1}" /></div>
      <div style="display:flex;gap:12px;margin-top:8px;">
        <button class="btn-save" onclick="saveModalItem()">💾 ${id?'Update':'Add'} Record</button>
        <button class="btn-secondary" onclick="closeModal()" style="padding:10px 20px;">Cancel</button>
      </div>`;
  }

  else if (type === 'skill') {
    title.textContent = id ? 'Edit Skill' : `Add ${skillType==='technical'?'Technical':'Soft'} Skill`;
    const sk = id ? cachedData.skills.find(s=>s.id===id) : null;
    body.innerHTML = `
      <div class="form-group"><label class="form-label">Skill Name</label>
        <input type="text" id="m-sname" class="form-input" placeholder="Python" value="${sk?.name||''}" /></div>
      <div class="form-group"><label class="form-label">Proficiency (0–100 %)</label>
        <input type="number" id="m-spct" class="form-input" min="0" max="100" placeholder="80" value="${sk?.percentage||''}" /></div>
      <div class="form-group"><label class="form-label">Display Order</label>
        <input type="number" id="m-sorder" class="form-input" placeholder="1" value="${sk?.order||''}" /></div>
      <div style="display:flex;gap:12px;margin-top:8px;">
        <button class="btn-save" onclick="saveModalItem()">💾 ${id?'Update':'Add'} Skill</button>
        <button class="btn-secondary" onclick="closeModal()" style="padding:10px 20px;">Cancel</button>
      </div>`;
  }

  else if (type === 'project') {
    title.textContent = id ? 'Edit Project' : 'Add New Project';
    const pr = id ? cachedData.projects.find(p=>p.id===id) : null;
    body.innerHTML = `
      <div class="form-group"><label class="form-label">Project Title</label>
        <input type="text" id="m-ptitle" class="form-input" placeholder="My Awesome Project" value="${pr?.title||''}" /></div>
      <div class="form-group"><label class="form-label">Description</label>
        <textarea id="m-pdesc" class="form-textarea" placeholder="Brief description...">${pr?.description||''}</textarea></div>
      <div class="form-group"><label class="form-label">Image URL (optional)</label>
        <input type="url" id="m-pimg" class="form-input" placeholder="https://..." value="${pr?.imageUrl||''}" /></div>
      <div class="form-group"><label class="form-label">Project Link (optional)</label>
        <input type="url" id="m-plink" class="form-input" placeholder="https://github.com/..." value="${pr?.link||''}" /></div>
      <div class="form-group"><label class="form-label">Display Order</label>
        <input type="number" id="m-porder" class="form-input" placeholder="1" value="${pr?.order||cachedData.projects.length+1}" /></div>
      <div style="display:flex;gap:12px;margin-top:8px;">
        <button class="btn-save" onclick="saveModalItem()">💾 ${id?'Update':'Add'} Project</button>
        <button class="btn-secondary" onclick="closeModal()" style="padding:10px 20px;">Cancel</button>
      </div>`;
  }

  overlay.classList.add('open');
};

window.closeModal = function() {
  $('modal-overlay').classList.remove('open');
  currentEditId = null; currentEditType = null;
};

window.closeModalOutside = function(e) {
  if (e.target === $('modal-overlay')) closeModal();
};

window.saveModalItem = async function() {
  if (!dbReady()) return;

  try {
    if (currentEditType === 'academic') {
      const data = {
        level:      val('m-level'),
        school:     val('m-school'),
        percentage: val('m-pct'),
        year:       val('m-year'),
        order:      parseInt(val('m-order'))||1,
      };
      if (!data.level || !data.school) { showToast('Level and school are required.','error'); return; }
      if (currentEditId) await db.collection('academics').doc(currentEditId).set(data, {merge:true});
      else               await db.collection('academics').add(data);
      showToast(`Academic record ${currentEditId?'updated':'added'}!`);
    }

    else if (currentEditType === 'skill') {
      const pct = parseInt(val('m-spct'))||0;
      const data = {
        name:       val('m-sname'),
        percentage: Math.min(100, Math.max(0, pct)),
        type:       currentSkillType,
        order:      parseInt(val('m-sorder'))||1,
      };
      if (!data.name) { showToast('Skill name is required.','error'); return; }
      if (currentEditId) await db.collection('skills').doc(currentEditId).set(data, {merge:true});
      else               await db.collection('skills').add(data);
      showToast(`Skill ${currentEditId?'updated':'added'}!`);
    }

    else if (currentEditType === 'project') {
      const data = {
        title:       val('m-ptitle'),
        description: val('m-pdesc'),
        imageUrl:    val('m-pimg'),
        link:        val('m-plink'),
        order:       parseInt(val('m-porder'))||1,
      };
      if (!data.title) { showToast('Project title is required.','error'); return; }
      if (currentEditId) await db.collection('projects').doc(currentEditId).set(data, {merge:true});
      else               await db.collection('projects').add(data);
      showToast(`Project ${currentEditId?'updated':'added'}!`);
    }

    closeModal();
  } catch(err) {
    showToast('Error: ' + err.message, 'error');
  }
};

// ═══════════════════════════════════════════════════════════
//  DELETE
// ═══════════════════════════════════════════════════════════
window.deleteItem = async function(collection, id) {
  if (!confirm('Are you sure you want to delete this item?')) return;
  if (!dbReady()) return;
  try {
    await db.collection(collection).doc(id).delete();
    showToast('Item deleted.');
  } catch(err) {
    showToast('Error: ' + err.message, 'error');
  }
};

// ═══════════════════════════════════════════════════════════
//  HELPERS
// ═══════════════════════════════════════════════════════════
window.handleLogin  = handleLogin;
window.handleLogout = handleLogout;

function dbReady() {
  if (window.db) return true;
  showToast('Firebase not configured. Edit firebase.js first.', 'error');
  return false;
}

// ═══════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {
  // Give firebase.js scripts time to execute (they're synchronous but
  // the browser still processes them before DOMContentLoaded fires)
  setTimeout(() => {
    if (typeof firebase === 'undefined' || !firebase.apps || !firebase.apps.length) {
      // Firebase SDK not loaded or not initialized — show demo mode
      showDemoBanner();
      return;
    }

    const authInstance = firebase.auth();

    // Use Firebase Auth as the single source of truth
    authInstance.onAuthStateChanged(user => {
      if (user) {
        // Logged in — show dashboard
        $('login-screen').style.display    = 'none';
        $('admin-dashboard').style.display = 'flex';
        if (!window.db) window.db = firebase.firestore();
        loadAllData();
      } else {
        // Not logged in — show login screen
        $('login-screen').style.display    = 'flex';
        $('admin-dashboard').style.display = 'none';
      }
    });

    // Override handleLogin to use local authInstance
    window.handleLogin = function(e) {
      e.preventDefault();
      const email = val('login-email');
      const pass  = val('login-password');
      const btn   = $('login-btn');
      const errEl = $('login-error');

      btn.textContent = 'Signing in…';
      btn.disabled = true;
      errEl.style.display = 'none';

      authInstance.signInWithEmailAndPassword(email, pass)
        .catch(err => {
          const map = {
            'auth/user-not-found':    'No account found with this email.',
            'auth/wrong-password':    'Incorrect password. Please try again.',
            'auth/invalid-email':     'Please enter a valid email address.',
            'auth/invalid-credential':'Invalid email or password.',
            'auth/too-many-requests': 'Too many failed attempts. Try again later.',
          };
          errEl.textContent = map[err.code] || 'Login failed. Please try again.';
          errEl.style.display = 'block';
          btn.textContent = 'Sign In →';
          btn.disabled = false;
        });
    };

    window.handleLogout = function() {
      authInstance.signOut();
    };

  }, 300);
});

function showDemoBanner() {
  $('login-screen').style.display    = 'none';
  $('admin-dashboard').style.display = 'flex';
  const main = document.querySelector('.admin-main');
  if (main && !main.querySelector('.demo-banner')) {
    const banner = document.createElement('div');
    banner.className = 'demo-banner';
    banner.style.cssText = 'background:rgba(250,204,21,.08);border:1px solid rgba(250,204,21,.3);border-radius:8px;padding:14px 18px;margin-bottom:24px;font-size:.85rem;color:#fde68a;';
    banner.innerHTML = '⚠️ <strong>Demo Mode</strong> — Firebase SDK not loaded. Check your internet connection and refresh.';
    main.prepend(banner);
  }
}
