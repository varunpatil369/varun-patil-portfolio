/**
 * script.js — Portfolio Page Logic
 * Handles default data rendering, Firebase real-time listeners, and GSAP animations
 */

'use strict';

// ═══════════════════════════════════════════════════════════
//  DEFAULT DATA  (used when Firebase is not yet configured)
// ═══════════════════════════════════════════════════════════
const DEFAULT = {
  profile:  { name: 'Varun Patil', role: 'MCA Student & Aspiring Software Developer' },
  personal: {
    fullName: 'Varun Patil', dob: 'January 1, 2001',
    location: 'Karnataka, India', languages: 'English, Hindi, Kannada',
    objective: 'To leverage my knowledge in software development and problem-solving to contribute effectively to a forward-thinking organization, while continuously growing as a developer and delivering impactful, high-quality solutions.'
  },
  academics: [
    { id:'a1', level:'10th Board (SSLC)',                   school:'[Your School Name]',      percentage:'85%',               year:'2019', order:1 },
    { id:'a2', level:'12th / PUC',                          school:'[Your College Name]',     percentage:'78%',               year:'2021', order:2 },
    { id:'a3', level:"Bachelor's Degree (BCA)",             school:'[Your University Name]',  percentage:'75%',               year:'2024', order:3 },
    { id:'a4', level:'MCA (Master of Computer Applications)',school:'[Your University Name]', percentage:'Currently Pursuing', year:'2026', order:4 },
  ],
  skills: [
    { id:'t1', name:'Python',       percentage:82, type:'technical', order:1 },
    { id:'t2', name:'Java',         percentage:75, type:'technical', order:2 },
    { id:'t3', name:'JavaScript',   percentage:78, type:'technical', order:3 },
    { id:'t4', name:'HTML & CSS',   percentage:88, type:'technical', order:4 },
    { id:'t5', name:'SQL',          percentage:72, type:'technical', order:5 },
    { id:'t6', name:'React.js',     percentage:65, type:'technical', order:6 },
    { id:'t7', name:'Firebase',     percentage:70, type:'technical', order:7 },
    { id:'t8', name:'Git & GitHub', percentage:80, type:'technical', order:8 },
    { id:'s1', name:'Communication',      percentage:85, type:'soft', order:1 },
    { id:'s2', name:'Problem Solving',    percentage:82, type:'soft', order:2 },
    { id:'s3', name:'Team Collaboration', percentage:88, type:'soft', order:3 },
    { id:'s4', name:'Leadership',         percentage:70, type:'soft', order:4 },
    { id:'s5', name:'Time Management',    percentage:75, type:'soft', order:5 },
  ],
  projects: [
    { id:'p1', title:'Face Recognition Attendance System', description:'A Flask-based attendance system using face recognition (OpenCV + dlib) to automatically mark student attendance in real time.', imageUrl:'', link:'#', order:1 },
    { id:'p2', title:'Personal Portfolio Website',         description:'A modern, responsive portfolio built with HTML, CSS, JavaScript, and Firebase Firestore for dynamic content management.', imageUrl:'', link:'#', order:2 },
    { id:'p3', title:'Student Management System',          description:'A Java desktop application to manage student records, attendance, and grades with a MySQL database backend.', imageUrl:'', link:'#', order:3 },
  ],
  resume:  { url: '#' },
  contact: { email:'varunpatil@email.com', phone:'+91 98765 43210', linkedin:'https://linkedin.com/in/varunpatil', github:'https://github.com/varunpatil' }
};

// ═══════════════════════════════════════════════════════════
//  DOM HELPERS
// ═══════════════════════════════════════════════════════════
const $  = (id) => document.getElementById(id);
const esc = (s) => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const setText = (id, v) => { const el=$(id); if(el) el.textContent = v||''; };
const setHref = (id, v) => { const el=$(id); if(el) el.href = v||'#'; };

// ═══════════════════════════════════════════════════════════
//  RENDER FUNCTIONS
// ═══════════════════════════════════════════════════════════
function renderProfile(d) {
  setText('hero-name',   d.name || DEFAULT.profile.name);
  setText('hero-role',   d.role || DEFAULT.profile.role);
  setText('footer-name', d.name || DEFAULT.profile.name);
}

function renderPersonal(d) {
  setText('personal-fullname',  d.fullName  || DEFAULT.personal.fullName);
  setText('personal-dob',       d.dob       || DEFAULT.personal.dob);
  setText('personal-location',  d.location  || DEFAULT.personal.location);
  setText('personal-languages', d.languages || DEFAULT.personal.languages);
  setText('personal-objective', d.objective || DEFAULT.personal.objective);
}

function renderAcademics(items) {
  const list = $('academics-list');
  if (!list) return;
  const sorted = [...items].sort((a,b) => (a.order||0)-(b.order||0));
  list.innerHTML = sorted.map(item => `
    <div class="timeline-item gsap-slide-left" data-gsap-new>
      <div class="timeline-dot"></div>
      <div class="glass-card timeline-card">
        <p class="timeline-level">${esc(item.level)}</p>
        <p class="timeline-school">${esc(item.school)}</p>
        <div class="timeline-meta">
          <span class="timeline-badge">📊 ${esc(item.percentage)}</span>
          <span class="timeline-badge">📅 ${esc(item.year)}</span>
        </div>
      </div>
    </div>`).join('');
  refreshAnimations();
}

function renderSkills(items) {
  const techEl = $('technical-skills-list');
  const softEl = $('soft-skills-list');
  if (!techEl || !softEl) return;

  const tech = items.filter(s => s.type==='technical').sort((a,b)=>(a.order||0)-(b.order||0));
  const soft = items.filter(s => s.type==='soft').sort((a,b)=>(a.order||0)-(b.order||0));

  const skillHTML = (s) => `
    <div class="skill-item">
      <div class="skill-header">
        <span class="skill-name">${esc(s.name)}</span>
        <span class="skill-pct">${s.percentage}%</span>
      </div>
      <div class="skill-bar-track">
        <div class="skill-bar-fill" data-pct="${s.percentage}" style="width:0%"></div>
      </div>
    </div>`;

  techEl.innerHTML = tech.map(skillHTML).join('');
  softEl.innerHTML = soft.map(skillHTML).join('');
  animateSkillBars();
}

function renderProjects(items) {
  const grid = $('projects-grid');
  if (!grid) return;
  const sorted = [...items].sort((a,b) => (a.order||0)-(b.order||0));

  if (!sorted.length) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text-muted);">
      No projects yet. <a href="admin.html" style="color:var(--accent-blue);">Add via Admin →</a></div>`;
    return;
  }

  grid.innerHTML = sorted.map(p => `
    <div class="glass-card project-card gsap-fade" data-gsap-new data-tilt>
      ${p.imageUrl
        ? `<img src="${esc(p.imageUrl)}" alt="${esc(p.title)}" class="project-image" loading="lazy"
               onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">
           <div class="project-image-placeholder" style="display:none;">🚀</div>`
        : `<div class="project-image-placeholder">🚀</div>`}
      <div class="project-content">
        <h3 class="project-title">${esc(p.title)}</h3>
        <p class="project-desc">${esc(p.description)}</p>
        ${p.link && p.link !== '#'
          ? `<a href="${esc(p.link)}" target="_blank" rel="noopener" class="project-link">
               View Project
               <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
             </a>`
          : `<span class="project-link" style="color:var(--text-muted);cursor:default;">Coming Soon</span>`}
      </div>
    </div>`).join('');

  initTiltEffect();
  refreshAnimations();
}

function renderResume(d) {
  const url = d.url || '#';
  setHref('resume-view-btn',     url);
  setHref('resume-download-btn', url);
}

function renderContact(d) {
  const email    = d.email    || DEFAULT.contact.email;
  const phone    = d.phone    || DEFAULT.contact.phone;
  const linkedin = d.linkedin || DEFAULT.contact.linkedin;
  const github   = d.github   || DEFAULT.contact.github;

  setText('contact-email',    email);
  setText('contact-phone',    phone);
  setText('contact-linkedin', linkedin.replace('https://',''));
  setText('contact-github',   github.replace('https://',''));
  setHref('contact-email-link',    `mailto:${email}`);
  setHref('contact-phone-link',    `tel:${phone.replace(/\s/g,'')}`);
  setHref('contact-linkedin-link', linkedin);
  setHref('contact-github-link',   github);
}

// ═══════════════════════════════════════════════════════════
//  GSAP ANIMATIONS
// ═══════════════════════════════════════════════════════════
function initHeroAnimations() {
  gsap.fromTo('.hero-badge',   { opacity:0, y:-20 }, { opacity:1, y:0, duration:.8, delay:.3, ease:'power3.out' });
  gsap.fromTo('#hero-name',    { opacity:0, y:70  }, { opacity:1, y:0, duration:1,  delay:.5, ease:'power3.out' });
  gsap.fromTo('#hero-role',    { opacity:0, y:40  }, { opacity:1, y:0, duration:.9, delay:.7, ease:'power3.out' });
  gsap.fromTo('.hero-actions', { opacity:0, y:30  }, { opacity:1, y:0, duration:.8, delay:.9, ease:'power3.out' });
}

function refreshAnimations() {
  // Animate any new gsap elements (marked data-gsap-new)
  gsap.utils.toArray('[data-gsap-new]').forEach(el => {
    el.removeAttribute('data-gsap-new');
    gsap.fromTo(el,
      el.classList.contains('gsap-slide-left') ? { opacity:0, x:-40 } : { opacity:0, y:30 },
      { opacity:1, x:0, y:0, duration:.7, ease:'power3.out',
        scrollTrigger: { trigger:el, start:'top 88%', once:true } });
  });
  ScrollTrigger.refresh();
}

function initScrollAnimations() {
  gsap.utils.toArray('.gsap-slide-up').forEach(el => {
    gsap.fromTo(el, { opacity:0, y:40 },
      { opacity:1, y:0, duration:.8, ease:'power3.out',
        scrollTrigger: { trigger:el, start:'top 85%', once:true } });
  });
  gsap.utils.toArray('.gsap-fade').forEach(el => {
    gsap.fromTo(el, { opacity:0 },
      { opacity:1, duration:.8, ease:'power2.out',
        scrollTrigger: { trigger:el, start:'top 85%', once:true } });
  });
}

function animateSkillBars() {
  document.querySelectorAll('.skill-bar-fill').forEach(fill => {
    gsap.fromTo(fill, { width:'0%' },
      { width: fill.dataset.pct + '%', duration:1.4, ease:'power2.out',
        scrollTrigger: { trigger:fill, start:'top 88%', once:true } });
  });
  ScrollTrigger.refresh();
}

// ═══════════════════════════════════════════════════════════
//  CARD TILT
// ═══════════════════════════════════════════════════════════
function initTiltEffect() {
  document.querySelectorAll('[data-tilt]').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const rx = ((e.clientY - r.top  - r.height/2) / (r.height/2)) * -6;
      const ry = ((e.clientX - r.left - r.width/2)  / (r.width/2))  *  6;
      card.style.transform = `translateY(-8px) scale(1.015) perspective(600px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

// ═══════════════════════════════════════════════════════════
//  NAVBAR
// ═══════════════════════════════════════════════════════════
function initNavbar() {
  const nav = $('navbar');
  window.addEventListener('scroll', () =>
    nav.classList.toggle('scrolled', window.scrollY > 50));
}

window.toggleMobileNav = function () {
  $('mobile-nav').classList.toggle('open');
  $('hamburger').classList.toggle('open');
};
window.closeMobileNav = function () {
  $('mobile-nav').classList.remove('open');
  $('hamburger').classList.remove('open');
};

// ═══════════════════════════════════════════════════════════
//  FIREBASE REAL-TIME LISTENERS
// ═══════════════════════════════════════════════════════════
function initFirebaseListeners() {
  if (!window.db) return;
  const db = window.db;

  const onErr = (label) => (e) => console.warn(`[Firebase:${label}]`, e.message);

  db.collection('profile').doc('main')
    .onSnapshot(s => { if(s.exists) renderProfile(s.data()); }, onErr('profile'));

  db.collection('personal').doc('main')
    .onSnapshot(s => { if(s.exists) renderPersonal(s.data()); }, onErr('personal'));

  db.collection('academics')
    .onSnapshot(s => renderAcademics(s.docs.map(d=>({id:d.id,...d.data()}))), onErr('academics'));

  db.collection('skills')
    .onSnapshot(s => renderSkills(s.docs.map(d=>({id:d.id,...d.data()}))), onErr('skills'));

  db.collection('projects')
    .onSnapshot(s => renderProjects(s.docs.map(d=>({id:d.id,...d.data()}))), onErr('projects'));

  db.collection('resume').doc('main')
    .onSnapshot(s => { if(s.exists) renderResume(s.data()); }, onErr('resume'));

  db.collection('contact').doc('main')
    .onSnapshot(s => { if(s.exists) renderContact(s.data()); }, onErr('contact'));
}

// ═══════════════════════════════════════════════════════════
//  INIT
// ═══════════════════════════════════════════════════════════
function init() {
  const yrEl = $('footer-year');
  if (yrEl) yrEl.textContent = new Date().getFullYear();

  // Render default data immediately so the page looks complete
  renderProfile(DEFAULT.profile);
  renderPersonal(DEFAULT.personal);
  renderAcademics(DEFAULT.academics);
  renderSkills(DEFAULT.skills);
  renderProjects(DEFAULT.projects);
  renderResume(DEFAULT.resume);
  renderContact(DEFAULT.contact);

  initNavbar();

  if (typeof gsap !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    initHeroAnimations();
    setTimeout(initScrollAnimations, 80);
  }

  // Override with live Firebase data if configured
  if (window.FIREBASE_CONFIGURED && window.db) {
    initFirebaseListeners();
  }
}

document.addEventListener('DOMContentLoaded', init);
