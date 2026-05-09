// TutorIA — Chat Frontend JS
// Se conecta al backend FastAPI local (Ollama) — sin claves API en el código

function getBackendUrl() {
  return document.getElementById('backendUrl').value.trim().replace(/\/$/, '');
}

// ── STATUS ──────────────────────────────────────────────────
async function checkStatus() {
  const badge = document.getElementById('status-badge');
  badge.textContent = '🔄 Verificando...';
  badge.className = 'status-badge';
  try {
    const res = await fetch(`${getBackendUrl()}/status`);
    const data = await res.json();
    const chunks = data.chunks_en_db || 0;
    badge.textContent = `🟢 Conectado · ${chunks} chunks`;
    badge.className = 'status-badge ok';
    const docsCount = document.getElementById('docs-count');
    docsCount.textContent = chunks > 0 ? `${chunks} fragmentos cargados` : 'Sin documentos';
    docsCount.className = chunks > 0 ? 'docs-count active' : 'docs-count';
  } catch {
    badge.textContent = '🔴 Sin conexión — ¿Está corriendo el backend?';
    badge.className = 'status-badge error';
  }
}

// ── UPLOAD ──────────────────────────────────────────────────
async function uploadFile(input) {
  const file = input.files[0];
  if (!file) return;

  const statusEl = document.getElementById('upload-status');
  const labelEl  = document.getElementById('uploadLabel');
  labelEl.textContent  = `⏳ Procesando ${file.name}...`;
  statusEl.textContent = 'Ingestando documento...';
  statusEl.className   = 'upload-status loading';

  const form = new FormData();
  form.append('file', file);

  try {
    const res  = await fetch(`${getBackendUrl()}/upload`, { method: 'POST', body: form });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || 'Error al subir');

    labelEl.textContent  = `✅ ${file.name}`;
    statusEl.textContent = `${data.chunks} fragmentos indexados`;
    statusEl.className   = 'upload-status ok';

    addBotMessage(`📄 Documento **"${file.name}"** cargado correctamente — ${data.chunks} fragmentos indexados. ¡Ya puedes hacerme preguntas sobre él!`);
    checkStatus();
  } catch (err) {
    labelEl.textContent  = '📄 PDF, TXT, MD o .pl';
    statusEl.textContent = `❌ ${err.message}`;
    statusEl.className   = 'upload-status error';
  }
  input.value = '';
}

// ── RESET ───────────────────────────────────────────────────
async function resetVectorstore() {
  if (!confirm('¿Limpiar todos los documentos del vectorstore?')) return;
  try {
    await fetch(`${getBackendUrl()}/reset`, { method: 'DELETE' });
    document.getElementById('upload-status').textContent = '';
    document.getElementById('uploadLabel').textContent   = '📄 PDF, TXT, MD o .pl';
    document.getElementById('status-badge').textContent  = '⚪ Sin verificar';
    document.getElementById('status-badge').className   = 'status-badge';
    document.getElementById('docs-count').textContent   = 'Sin documentos';
    document.getElementById('docs-count').className     = 'docs-count';
    addBotMessage('🗑️ Vectorstore limpiado. Puedes cargar un nuevo documento.');
  } catch {
    alert('Error al conectar con el backend.');
  }
}

// ── CHAT ────────────────────────────────────────────────────
function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendQuery();
  }
}

async function sendQuery() {
  const input  = document.getElementById('queryInput');
  const sendBtn= document.getElementById('sendBtn');
  const query  = input.value.trim();
  if (!query) return;

  addUserMessage(query);
  input.value = '';
  sendBtn.disabled = true;

  const typingId = addTypingIndicator();

  try {
    const res  = await fetch(`${getBackendUrl()}/ask`, {
      method : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify({ pregunta: query })
    });
    const data = await res.json();
    removeTypingIndicator(typingId);

    if (!res.ok) {
      addBotMessage(`⚠️ ${data.detail || 'Error del servidor'}`);
    } else {
      addBotMessage(data.respuesta, data.fuentes || []);
    }
  } catch {
    removeTypingIndicator(typingId);
    addBotMessage('⚠️ No pude conectar con el backend. Verifica que esté corriendo en la URL configurada.');
  }

  sendBtn.disabled = false;
  input.focus();
}

// ── RENDER HELPERS ──────────────────────────────────────────
function addUserMessage(text) {
  const msgs = document.getElementById('messages');
  msgs.insertAdjacentHTML('beforeend', `
    <div class="message user-message">
      <div class="msg-avatar">👤</div>
      <div class="msg-bubble">${escapeHtml(text)}</div>
    </div>
  `);
  scrollToBottom();
}

function addBotMessage(text, sources = []) {
  const msgs = document.getElementById('messages');
  const sourcesHtml = sources.length ? `
    <div class="sources-block">
      <div class="src-label">📄 FUENTES</div>
      ${sources.map(s => `
        <div class="source-item">
          📎 ${escapeHtml(s.archivo)} — pág. ${s.pagina}
          <span class="src-excerpt">${escapeHtml(s.fragmento)}</span>
        </div>
      `).join('')}
    </div>
  ` : '';

  msgs.insertAdjacentHTML('beforeend', `
    <div class="message bot-message">
      <div class="msg-avatar">🤖</div>
      <div class="msg-bubble">
        <p>${renderMarkdown(text)}</p>
        ${sourcesHtml}
      </div>
    </div>
  `);
  scrollToBottom();
}

function addTypingIndicator() {
  const id   = 'typing-' + Date.now();
  const msgs = document.getElementById('messages');
  msgs.insertAdjacentHTML('beforeend', `
    <div id="${id}" class="message bot-message">
      <div class="msg-avatar">🤖</div>
      <div class="msg-bubble">
        <div class="typing-indicator"><span></span><span></span><span></span></div>
      </div>
    </div>
  `);
  scrollToBottom();
  return id;
}

function removeTypingIndicator(id) {
  document.getElementById(id)?.remove();
}

function scrollToBottom() {
  const msgs = document.getElementById('messages');
  msgs.scrollTop = msgs.scrollHeight;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderMarkdown(text) {
  // Minimal markdown: bold, code, newlines
  return escapeHtml(text)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br/>');
}

// ── DRAG & DROP upload ───────────────────────────────────────
const uploadArea = document.getElementById('uploadArea');
uploadArea.addEventListener('dragover', e => { e.preventDefault(); uploadArea.style.borderColor = 'var(--accent)'; });
uploadArea.addEventListener('dragleave', () => { uploadArea.style.borderColor = ''; });
uploadArea.addEventListener('drop', e => {
  e.preventDefault();
  uploadArea.style.borderColor = '';
  const file = e.dataTransfer.files[0];
  if (file) {
    const dt = new DataTransfer();
    dt.items.add(file);
    document.getElementById('fileInput').files = dt.files;
    uploadFile(document.getElementById('fileInput'));
  }
});

// Auto-check status on load
window.addEventListener('DOMContentLoaded', () => setTimeout(checkStatus, 500));
