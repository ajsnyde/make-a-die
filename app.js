'use strict';

const COLORS = {
  teal: 'linear-gradient(135deg,#126d63 0%,#35b59c 48%,#0b554f 100%)',
  violet: 'linear-gradient(135deg,#4d397f 0%,#a187d1 48%,#41336c 100%)',
  red: 'linear-gradient(135deg,#7d2c40 0%,#cf5c69 48%,#71253a 100%)',
  gold: 'linear-gradient(135deg,#98702f 0%,#dfb965 48%,#74501f 100%)',
  blue: 'linear-gradient(135deg,#244e7a 0%,#4c91c5 48%,#173b66 100%)',
  silver: 'linear-gradient(135deg,#687780 0%,#c4cdce 48%,#566169 100%)'
};
const SYMBOLS = {dot:'●',star:'✦',moon:'☾',bolt:'ϟ',heart:'♥',crown:'♛',leaf:'❧',flower:'✿'};
const STORAGE_KEY = 'make-a-die.designs.v1';
const state = { color:'teal', selectedFace:0, faces:Array(6).fill(null), rotationX:-24, rotationY:-34, dragging:false, startX:0, startY:0, lastX:0, lastY:0 };
const cube = document.getElementById('die-cube');
const stage = document.getElementById('preview-stage');

function renderCube() {
  cube.style.setProperty('--metal', COLORS[state.color]);
  cube.style.transform = `translateZ(-83px) rotateX(${state.rotationX}deg) rotateY(${state.rotationY}deg)`;
  document.querySelectorAll('.cube-face').forEach((face, index) => {
    face.replaceChildren();
    const design = state.faces[index];
    if (!design) return;
    if (design.type === 'image' && design.value) {
      const image = document.createElement('img');
      image.className = 'face-art';
      image.src = design.value;
      image.alt = `Artwork on face ${index + 1}`;
      face.append(image);
    } else if (design.type === 'symbol' && SYMBOLS[design.value]) {
      const symbol = document.createElement('span');
      symbol.className = `face-symbol ${design.value}`;
      symbol.textContent = SYMBOLS[design.value];
      face.append(symbol);
    }
  });
  document.querySelectorAll('.face-tab').forEach((tab, index) => {
    tab.classList.toggle('has-art', Boolean(state.faces[index]));
  });
}

function selectFace(index) {
  state.selectedFace = index;
  document.querySelectorAll('.face-tab').forEach((tab, i) => tab.classList.toggle('active', i === index));
  document.getElementById('current-face-number').textContent = String(index + 1);
  document.querySelectorAll('.preset').forEach(button => button.classList.toggle('selected', state.faces[index]?.type === 'symbol' && state.faces[index].value === button.dataset.symbol));
}

document.querySelectorAll('.color-option').forEach(button => button.addEventListener('click', () => {
  state.color = button.dataset.color;
  document.querySelectorAll('.color-option').forEach(option => {
    const selected = option === button;
    option.classList.toggle('selected', selected);
    option.setAttribute('aria-pressed', String(selected));
  });
  renderCube();
}));
document.querySelectorAll('.face-tab').forEach(button => button.addEventListener('click', () => selectFace(Number(button.dataset.face))));
document.querySelectorAll('.preset').forEach(button => button.addEventListener('click', () => {
  state.faces[state.selectedFace] = {type:'symbol', value:button.dataset.symbol};
  document.querySelectorAll('.preset').forEach(preset => preset.classList.toggle('selected', preset === button));
  renderCube();
}));
document.getElementById('face-upload').addEventListener('change', event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) { announce('Please choose an image file.'); event.target.value = ''; return; }
  const reader = new FileReader();
  reader.addEventListener('load', () => {
    state.faces[state.selectedFace] = {type:'image', value:reader.result};
    document.querySelectorAll('.preset').forEach(button => button.classList.remove('selected'));
    renderCube();
    announce(`Image added to face ${state.selectedFace + 1}. Save the design to keep it.`);
    event.target.value = '';
  });
  reader.addEventListener('error', () => announce('That image could not be opened. Try another file.'));
  reader.readAsDataURL(file);
});
document.getElementById('clear-face').addEventListener('click', () => {
  state.faces[state.selectedFace] = null;
  document.querySelectorAll('.preset').forEach(button => button.classList.remove('selected'));
  renderCube();
  announce(`Face ${state.selectedFace + 1} cleared.`);
});

function announce(message) { document.getElementById('storage-message').textContent = message; }
function getDesigns() {
  try { const designs = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(designs) ? designs : []; }
  catch { return []; }
}
function refreshDesignList(selectId = '') {
  const select = document.getElementById('saved-designs');
  const designs = getDesigns();
  select.replaceChildren();
  if (!designs.length) {
    const option = document.createElement('option'); option.value = ''; option.textContent = 'No saved designs yet'; select.append(option); return;
  }
  designs.forEach(design => {
    const option = document.createElement('option'); option.value = design.id; option.textContent = design.name; select.append(option);
  });
  if (selectId) select.value = selectId;
}
document.getElementById('save-design').addEventListener('click', () => {
  const designs = getDesigns();
  const id = (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const name = document.getElementById('design-name').value.trim() || `My die ${designs.length + 1}`;
  designs.unshift({id, name, color:state.color, faces:state.faces, updatedAt:new Date().toISOString()});
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(designs));
    refreshDesignList(id);
    document.getElementById('design-name').value = name;
    announce(`“${name}” saved in this browser.`);
  } catch (error) {
    announce(error?.name === 'QuotaExceededError' ? 'Browser storage is full. Try smaller images or remove saved designs.' : 'Could not save this design in browser storage.');
  }
});
document.getElementById('load-design').addEventListener('click', () => {
  const design = getDesigns().find(item => item.id === document.getElementById('saved-designs').value);
  if (!design) return announce('Choose a saved design first.');
  state.color = COLORS[design.color] ? design.color : 'teal';
  state.faces = Array.isArray(design.faces) ? [...design.faces.slice(0, 6), ...Array(Math.max(0, 6 - design.faces.length)).fill(null)] : Array(6).fill(null);
  document.getElementById('design-name').value = design.name;
  document.querySelectorAll('.color-option').forEach(button => {
    const selected = button.dataset.color === state.color;
    button.classList.toggle('selected', selected); button.setAttribute('aria-pressed', String(selected));
  });
  renderCube(); selectFace(0); announce(`“${design.name}” loaded.`);
});
document.getElementById('delete-design').addEventListener('click', () => {
  const select = document.getElementById('saved-designs');
  if (!select.value) return announce('Choose a saved design to delete.');
  const remaining = getDesigns().filter(item => item.id !== select.value);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining)); refreshDesignList(); announce('Saved design deleted from this browser.'); }
  catch { announce('Could not update browser storage.'); }
});

stage.addEventListener('pointerdown', event => {
  state.dragging = true; state.startX = event.clientX; state.startY = event.clientY; state.lastX = event.clientX; state.lastY = event.clientY;
  stage.setPointerCapture(event.pointerId);
});
stage.addEventListener('pointermove', event => {
  if (!state.dragging) return;
  const dx = event.clientX - state.lastX; const dy = event.clientY - state.lastY;
  state.rotationY += dx * .65; state.rotationX -= dy * .65;
  state.lastX = event.clientX; state.lastY = event.clientY; renderCube();
});
function stopDragging() { state.dragging = false; }
stage.addEventListener('pointerup', stopDragging);
stage.addEventListener('pointercancel', stopDragging);
document.getElementById('reset-view').addEventListener('click', () => { state.rotationX = -24; state.rotationY = -34; renderCube(); });
document.getElementById('year').textContent = new Date().getFullYear();
refreshDesignList();
renderCube();
