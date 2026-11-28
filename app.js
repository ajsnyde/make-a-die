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
const DB_NAME = 'make-a-die';
const DB_VERSION = 1;
const STORE_NAME = 'designs';
const CUBE_FACE_NUMBERS = [3, 6, 4, 2, 1, 5];
const NET_ROTATIONS = [0, 180, -90, 90, 180, 0];
const state = {
  color:'teal', selectedFace:0,
  faces:Array.from({length:6}, (_, i) => ({type:'number', value:String(i + 1), rotation:0, scale:100})),
  rotationX:-24, rotationY:-34, dragging:false, lastX:0, lastY:0
};
const cube = document.getElementById('die-cube');
const stage = document.getElementById('preview-stage');
let database;

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, {keyPath:'id'});
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function transactionDone(transaction) {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error('Database transaction aborted'));
  });
}
async function listDesigns() {
  const transaction = database.transaction(STORE_NAME, 'readonly');
  const done = transactionDone(transaction);
  const designs = await new Promise((resolve, reject) => {
    const request = transaction.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
  await done;
  return designs.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}
async function writeDesign(design) {
  const transaction = database.transaction(STORE_NAME, 'readwrite');
  const done = transactionDone(transaction);
  transaction.objectStore(STORE_NAME).put(design);
  await done;
}
async function removeDesign(id) {
  const transaction = database.transaction(STORE_NAME, 'readwrite');
  const done = transactionDone(transaction);
  transaction.objectStore(STORE_NAME).delete(id);
  await done;
}

function renderCube() {
  cube.style.setProperty('--metal', COLORS[state.color] || COLORS.teal);
  cube.style.transform = `translateZ(-83px) rotateX(${state.rotationX}deg) rotateY(${state.rotationY}deg)`;
  document.querySelectorAll('.cube-face').forEach((face, surfaceIndex) => {
    face.replaceChildren();
    const number = CUBE_FACE_NUMBERS[surfaceIndex];
    const design = state.faces[number - 1];
    if (!design) return;
    if (design.type === 'image' && design.value) {
      const image = document.createElement('img');
      image.className = 'face-art';
      image.src = design.value;
      image.alt = `Artwork for die face ${number}`;
      image.style.transform = `rotate(${Number(design.rotation) || 0}deg) scale(${(Number(design.scale) || 100) / 100})`;
      face.append(image);
    } else if (design.type === 'symbol' && SYMBOLS[design.value]) {
      const symbol = document.createElement('span');
      symbol.className = `face-symbol ${design.value}`;
      symbol.textContent = SYMBOLS[design.value];
      symbol.style.transform = `rotate(${NET_ROTATIONS[number - 1] + (Number(design.rotation) || 0)}deg)`;
      face.append(symbol);
    } else if (design.type === 'number') {
      const numeral = document.createElement('span');
      numeral.className = 'face-symbol die-numeral';
      numeral.textContent = design.value || String(number);
      numeral.style.transform = `rotate(${NET_ROTATIONS[number - 1]}deg)`;
      face.append(numeral);
    }
  });
  document.querySelectorAll('.face-tab').forEach((tab, index) => {
    tab.classList.toggle('has-art', Boolean(state.faces[index] && state.faces[index].type !== 'number'));
  });
  updateImageControls();
}
function selectFace(index) {
  state.selectedFace = index;
  document.querySelectorAll('.face-tab').forEach((tab, i) => tab.classList.toggle('active', i === index));
  document.getElementById('current-face-number').textContent = String(index + 1);
  document.querySelectorAll('.preset').forEach(button => button.classList.toggle('selected', state.faces[index]?.type === 'symbol' && state.faces[index].value === button.dataset.symbol));
  updateImageControls();
}
function announce(message) { document.getElementById('storage-message').textContent = message; }

const imageTools = document.createElement('div');
imageTools.className = 'image-tools';
imageTools.innerHTML = '<button class="button secondary image-rotate" type="button" id="rotate-image">Rotate 90°</button><label class="image-scale-label" for="image-scale">Image size <output id="image-scale-value">100%</output></label><input id="image-scale" type="range" min="25" max="200" step="5" value="100" aria-label="Resize face image">';
document.querySelector('.face-editor').append(imageTools);
const scaleInput = document.getElementById('image-scale');
function updateImageControls() {
  const design = state.faces[state.selectedFace];
  const enabled = design?.type === 'image';
  imageTools.classList.toggle('is-disabled', !enabled);
  document.getElementById('rotate-image').disabled = !enabled;
  scaleInput.disabled = !enabled;
  scaleInput.value = String(design?.scale || 100);
  document.getElementById('image-scale-value').value = `${scaleInput.value}%`;
}
document.getElementById('rotate-image').addEventListener('click', () => {
  const design = state.faces[state.selectedFace];
  if (design?.type !== 'image') return;
  design.rotation = ((Number(design.rotation) || 0) + 90) % 360;
  renderCube();
});
scaleInput.addEventListener('input', () => {
  const design = state.faces[state.selectedFace];
  if (design?.type !== 'image') return;
  design.scale = Number(scaleInput.value);
  document.getElementById('image-scale-value').value = `${scaleInput.value}%`;
  renderCube();
});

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
  state.faces[state.selectedFace] = {type:'symbol', value:button.dataset.symbol, rotation:0, scale:100};
  document.querySelectorAll('.preset').forEach(preset => preset.classList.toggle('selected', preset === button));
  renderCube();
}));
document.getElementById('face-upload').addEventListener('change', event => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) { announce('Please choose an image file.'); event.target.value = ''; return; }
  const reader = new FileReader();
  reader.addEventListener('load', () => {
    state.faces[state.selectedFace] = {type:'image', value:reader.result, rotation:0, scale:100};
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

async function refreshDesignList(selectId = '') {
  const select = document.getElementById('saved-designs');
  const designs = await listDesigns();
  select.replaceChildren();
  if (!designs.length) {
    const option = document.createElement('option'); option.value = ''; option.textContent = 'No saved designs yet'; select.append(option); return;
  }
  designs.forEach(design => {
    const option = document.createElement('option'); option.value = design.id; option.textContent = design.name; select.append(option);
  });
  if (selectId) select.value = selectId;
}
document.getElementById('save-design').addEventListener('click', async () => {
  const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const name = document.getElementById('design-name').value.trim() || `My die ${(await listDesigns()).length + 1}`;
  try {
    await writeDesign({id, name, color:state.color, faces:state.faces, updatedAt:new Date().toISOString()});
    await refreshDesignList(id);
    document.getElementById('design-name').value = name;
    announce(`“${name}” saved in this browser.`);
  } catch (error) {
    announce(error?.name === 'QuotaExceededError' ? 'Browser storage is full. Try smaller images or remove saved designs.' : 'Could not save this design in IndexedDB.');
  }
});
document.getElementById('load-design').addEventListener('click', async () => {
  try {
    const design = (await listDesigns()).find(item => item.id === document.getElementById('saved-designs').value);
    if (!design) return announce('Choose a saved design first.');
    state.color = COLORS[design.color] ? design.color : 'teal';
    state.faces = Array.isArray(design.faces) ? [...design.faces.slice(0, 6), ...Array(Math.max(0, 6 - design.faces.length)).fill(null)] : Array(6).fill(null);
    document.getElementById('design-name').value = design.name;
    document.querySelectorAll('.color-option').forEach(button => {
      const selected = button.dataset.color === state.color;
      button.classList.toggle('selected', selected); button.setAttribute('aria-pressed', String(selected));
    });
    renderCube(); selectFace(0); announce(`“${design.name}” loaded.`);
  } catch { announce('Could not load designs from IndexedDB.'); }
});
document.getElementById('delete-design').addEventListener('click', async () => {
  const select = document.getElementById('saved-designs');
  if (!select.value) return announce('Choose a saved design to delete.');
  try { await removeDesign(select.value); await refreshDesignList(); announce('Saved design deleted from this browser.'); }
  catch { announce('Could not update IndexedDB.'); }
});

stage.addEventListener('pointerdown', event => {
  state.dragging = true; state.lastX = event.clientX; state.lastY = event.clientY;
  stage.setPointerCapture(event.pointerId);
});
stage.addEventListener('pointermove', event => {
  if (!state.dragging) return;
  state.rotationY += (event.clientX - state.lastX) * .65;
  state.rotationX -= (event.clientY - state.lastY) * .65;
  state.lastX = event.clientX; state.lastY = event.clientY; renderCube();
});
function stopDragging() { state.dragging = false; }
stage.addEventListener('pointerup', stopDragging);
stage.addEventListener('pointercancel', stopDragging);
document.getElementById('reset-view').addEventListener('click', () => { state.rotationX = -24; state.rotationY = -34; renderCube(); });
document.getElementById('year').textContent = new Date().getFullYear();

(async function initialize() {
  try {
    database = await openDatabase();
    await refreshDesignList();
  } catch {
    announce('Browser storage is unavailable. You can still design, but saving is disabled.');
    document.getElementById('save-design').disabled = true;
  }
  renderCube();
})();
