// ---------------------------------- RENDER KARTU ---------------------------------- //
// Data diambil dari data.js (projects & team)

const portfolioGrid = document.querySelector('.portfolio-grid');
const teamGrid = document.querySelector('.team-grid');

// Kelas animasi kartu tim bergantian: kanan, bawah, kiri (sama seperti sebelumnya)
const teamAnimations = ['fadeinright', 'fadeindown', 'fadeinleft'];

portfolioGrid.innerHTML = projects
  .map(
    (p, i) => `
    <div class="portfolio-item" data-project="${i}">
        <img src="${p.image}" alt="${p.title}">
        <div class="portfolio-overlay">
            <h4>${p.title}</h4>
            <p>${p.summary}</p>
            <span class="more">Lihat detail</span>
        </div>
    </div>
`
  )
  .join('');

teamGrid.innerHTML = team
  .map(
    (m, i) => `
    <div class="team-member ${teamAnimations[i % teamAnimations.length]}" data-member="${i}">
        <img src="${m.photo}" alt="${m.name}">
        <h4>${m.name}</h4>
        <p>${m.role}</p>
    </div>
`
  )
  .join('');

// ---------------------------------- MODAL ---------------------------------- //
// Satu modal proyek dan satu modal profil, isinya diganti sesuai kartu yang diklik

const projectModal = document.getElementById('projectModal');
const memberModal = document.getElementById('memberModal');

function openModal(modal) {
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  window.kdmLenis?.stop();
}

function closeModal(modal) {
  modal.classList.remove('open');
  document.body.style.overflow = '';
  window.kdmLenis?.start();
}

function showProject(index) {
  const p = projects[index];
  document.getElementById('projectTitle').textContent = p.title;
  document.getElementById('projectImage').src = p.image;
  document.getElementById('projectDesc').innerHTML = p.description
    .map((t) => `<p>${t}</p>`)
    .join('');
  document.getElementById('projectDate').textContent = p.date;
  openModal(projectModal);
}

function showMember(index) {
  const m = team[index];
  document.getElementById('memberPhoto').src = m.photo;
  document.getElementById('memberName').textContent = m.name;
  document.getElementById('memberBio').innerHTML = m.bio.map((t) => `<p>${t}</p>`).join('');
  document.getElementById('memberRole').textContent = m.role;
  openModal(memberModal);
}

// Klik kartu -> buka modal (event delegation: satu listener per grid)
portfolioGrid.addEventListener('click', (e) => {
  const card = e.target.closest('[data-project]');
  if (card) showProject(Number(card.dataset.project));
});

teamGrid.addEventListener('click', (e) => {
  const card = e.target.closest('[data-member]');
  if (card) showMember(Number(card.dataset.member));
});

// Tutup modal: klik tombol X, klik area gelap di luar kotak, atau tekan Esc
document.addEventListener('click', (e) => {
  if (e.target.classList.contains('modal-close')) {
    closeModal(e.target.closest('.modal'));
  } else if (e.target.classList.contains('modal')) {
    closeModal(e.target);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal').forEach(closeModal);
  }
});

// ---------------------------------- NAVBAR (HAMBURGER) ---------------------------------- //

const hamburger = document.querySelector('.hamburger');
const navLinks = document.querySelector('.nav-links');

hamburger.addEventListener('click', () => {
  hamburger.classList.toggle('active');
  navLinks.classList.toggle('active');
});

document.querySelectorAll('.nav-links a').forEach((link) =>
  link.addEventListener('click', () => {
    hamburger.classList.remove('active');
    navLinks.classList.remove('active');
  })
);
