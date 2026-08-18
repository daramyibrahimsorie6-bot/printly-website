// ============================================================
// Printly SL — order form logic
// ============================================================

// >>> CONFIG: replace with the real business WhatsApp number
// Format: country code + number, no "+", no spaces (Sierra Leone = 232)
const WHATSAPP_NUMBER = "23272724619";

const PRICE_BW = 2;     // Le per black & white page
const PRICE_COLOR = 7;  // Le per color page

// ---------- State ----------
let uploadedFiles = []; // { name, size }

// ---------- Elements ----------
const dropzone = document.getElementById('dropzone');
const fileInput = document.getElementById('file-input');
const fileListEl = document.getElementById('file-list');

const bwInput = document.getElementById('bw-pages');
const colorInput = document.getElementById('color-pages');

const form = document.getElementById('order-form');
const resetBtn = document.getElementById('reset-btn');
const toast = document.getElementById('toast');

// ============================================================
// File upload (drag & drop + click to browse)
// ============================================================
if (dropzone) {
  dropzone.addEventListener('click', () => fileInput.click());

  ['dragenter', 'dragover'].forEach(evt =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    })
  );

  ['dragleave', 'drop'].forEach(evt =>
    dropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
    })
  );

  dropzone.addEventListener('drop', (e) => {
    handleFiles(e.dataTransfer.files);
  });

  fileInput.addEventListener('change', (e) => {
    handleFiles(e.target.files);
    fileInput.value = ""; // allow re-adding the same file later
  });
}

function handleFiles(fileArr) {
  Array.from(fileArr).forEach(f => {
    uploadedFiles.push({ name: f.name, size: f.size });
  });
  renderFileList();
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function fileKind(name) {
  const ext = name.split('.').pop().toLowerCase();
  if (ext === 'pdf') return { cls: 'pdf', label: 'PDF' };
  if (['doc', 'docx'].includes(ext)) return { cls: 'doc', label: 'DOC' };
  if (['jpg', 'jpeg', 'png'].includes(ext)) return { cls: 'img', label: 'IMG' };
  return { cls: 'other', label: ext.toUpperCase().slice(0, 3) };
}

function renderFileList() {
  fileListEl.innerHTML = '';
  uploadedFiles.forEach((f, idx) => {
    const kind = fileKind(f.name);
    const row = document.createElement('div');
    row.className = 'file-row';
    row.innerHTML = `
      <div class="f-icon ${kind.cls}">${kind.label}</div>
      <div class="f-meta">
        <div class="f-name">${escapeHtml(f.name)}</div>
        <div class="f-size">${formatSize(f.size)}</div>
      </div>
      <button type="button" class="f-remove" aria-label="Remove file" data-idx="${idx}">✕</button>
    `;
    fileListEl.appendChild(row);
  });

  fileListEl.querySelectorAll('.f-remove').forEach(btn => {
    btn.addEventListener('click', () => {
      uploadedFiles.splice(Number(btn.dataset.idx), 1);
      renderFileList();
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ============================================================
// Page counters (+ / -)
// ============================================================
document.querySelectorAll('.counter button').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.target);
    const dir = Number(btn.dataset.dir);
    let val = parseInt(target.value, 10) || 0;
    val = Math.max(0, val + dir);
    target.value = val;
    updateSummary();
  });
});

[bwInput, colorInput].forEach(input => {
  input.addEventListener('input', () => {
    if (input.value === '' ) return;
    input.value = Math.max(0, parseInt(input.value, 10) || 0);
    updateSummary();
  });
});

// ============================================================
// Order summary calculation
// ============================================================
function updateSummary() {
  const bwCount = Math.max(0, parseInt(bwInput.value, 10) || 0);
  const colorCount = Math.max(0, parseInt(colorInput.value, 10) || 0);

  const bwTotal = bwCount * PRICE_BW;
  const colorTotal = colorCount * PRICE_COLOR;
  const subtotal = bwTotal + colorTotal;

  document.getElementById('sum-bw-count').textContent = bwCount;
  document.getElementById('sum-color-count').textContent = colorCount;
  document.getElementById('sum-bw-total').textContent = bwTotal;
  document.getElementById('sum-color-total').textContent = colorTotal;
  document.getElementById('sum-subtotal').textContent = subtotal;
  document.getElementById('sum-total').textContent = subtotal;

  return { bwCount, colorCount, bwTotal, colorTotal, subtotal };
}

updateSummary();

// ============================================================
// Reset form
// ============================================================
resetBtn.addEventListener('click', () => {
  form.reset();
  uploadedFiles = [];
  renderFileList();
  bwInput.value = 0;
  colorInput.value = 0;
  updateSummary();
  showToast('Form has been reset');
});

// ============================================================
// Send order via WhatsApp
// ============================================================
form.addEventListener('submit', (e) => {
  e.preventDefault();

  const name = document.getElementById('full-name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const email = document.getElementById('email').value.trim();
  const pickup = document.getElementById('pickup').value;
  const instructions = document.getElementById('instructions').value.trim();

  if (!name) return invalidField('full-name', 'Please enter your full name.');
  if (!phone) return invalidField('phone', 'Please enter your phone number.');
  if (!pickup) return invalidField('pickup', 'Please select a pickup location.');

  const { bwCount, colorCount, bwTotal, colorTotal, subtotal } = updateSummary();

  if (bwCount === 0 && colorCount === 0) {
    showToast('Please add at least one page to print.');
    return;
  }

  const lines = [
    `*New Print Order — Printly SL*`,
    ``,
    `*Name:* ${name}`,
    `*Phone:* ${phone}`,
    email ? `*Email:* ${email}` : null,
    `*Pickup Location:* ${pickup}`,
    ``,
    `*Files (${uploadedFiles.length}):*`,
    ...(uploadedFiles.length
      ? uploadedFiles.map(f => `  • ${f.name} (${formatSize(f.size)})`)
      : ['  • (Files to be sent in this chat)']),
    ``,
    `*Black & White Pages:* ${bwCount} × Le ${PRICE_BW} = Le ${bwTotal}`,
    `*Color Pages:* ${colorCount} × Le ${PRICE_COLOR} = Le ${colorTotal}`,
    `*Total: Le ${subtotal}*`,
    instructions ? `` : null,
    instructions ? `*Special Instructions:* ${instructions}` : null,
  ].filter(Boolean);

  const message = lines.join('\n');
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  window.open(url, '_blank');
  showToast('Opening WhatsApp with your order…');
});

function invalidField(id, msg) {
  const el = document.getElementById(id);
  el.focus();
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  showToast(msg);
}

// ============================================================
// Toast helper
// ============================================================
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
}

document.getElementById('year') && (document.getElementById('year').textContent = new Date().getFullYear());
