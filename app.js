// ==========================================
//  OrganizaT – app.js
// ==========================================

// ---------- STATE ----------
let tasks = JSON.parse(localStorage.getItem('organizat_tasks') || '[]');
let trash = JSON.parse(localStorage.getItem('organizat_trash') || '[]');
let editingId = null;

// Default demo tasks if first visit
if (tasks.length === 0) {
  tasks = [
    { id: 1, text: 'Estudiar para el examen de matemáticas', done: false },
    { id: 2, text: 'Hacer la tarea de tecnología',          done: true  },
    { id: 3, text: 'Leer 20 páginas del libro',             done: false },
    { id: 4, text: 'Hacer ejercicio',                       done: false },
    { id: 5, text: 'Organizar apuntes de química',          done: true  },
  ];
  saveTasks();
}

// ---------- UTILS ----------
function saveTasks() {
  localStorage.setItem('organizat_tasks', JSON.stringify(tasks));
}
function saveTrash() {
  localStorage.setItem('organizat_trash', JSON.stringify(trash));
}
function nextId() {
  return tasks.length > 0 ? Math.max(...tasks.map(t => t.id)) + 1 : 1;
}

// ---------- RENDER ----------
function render() {
  const filter = document.getElementById('filterSelect').value;
  const list   = document.getElementById('taskList');
  const empty  = document.getElementById('emptyState');

  let visible = tasks;
  if (filter === 'pendientes')  visible = tasks.filter(t => !t.done);
  if (filter === 'completadas') visible = tasks.filter(t =>  t.done);

  list.innerHTML = '';

  if (visible.length === 0) {
    empty.style.display = 'block';
  } else {
    empty.style.display = 'none';
    visible.forEach(t => {
      const li = document.createElement('li');
      li.className = 'task-item';
      li.dataset.id = t.id;
      li.innerHTML = `
        <div class="task-check ${t.done ? 'checked' : ''}" data-id="${t.id}">
          ${t.done ? '✓' : ''}
        </div>
        <span class="task-text ${t.done ? 'done' : ''}">${escapeHTML(t.text)}</span>
        <div class="task-actions">
          <button class="btn-edit" title="Editar" data-id="${t.id}">✏️</button>
          <button class="btn-delete" title="Eliminar" data-id="${t.id}">🗑️</button>
        </div>
      `;
      list.appendChild(li);
    });
  }

  updateStats();
}

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

function updateStats() {
  document.getElementById('totalCount').textContent   = tasks.length;
  document.getElementById('doneCount').textContent    = tasks.filter(t =>  t.done).length;
  document.getElementById('pendingCount').textContent = tasks.filter(t => !t.done).length;
}

// ---------- DATE ----------
function setDate() {
  const now  = new Date();
  const days = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
  const mons = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  document.getElementById('dateText').textContent = `${now.getDate()} de ${mons[now.getMonth()]} de ${now.getFullYear()}`;
  document.getElementById('dayText').textContent  = days[now.getDay()];
}

// ---------- ADD TASK ----------
document.getElementById('addBtn').addEventListener('click', addTask);
document.getElementById('taskInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') addTask();
});

function addTask() {
  const input = document.getElementById('taskInput');
  const text  = input.value.trim();
  if (!text) { input.focus(); return; }
  tasks.push({ id: nextId(), text, done: false });
  saveTasks();
  render();
  input.value = '';
  input.focus();
}

// ---------- DELEGATE CLICKS (check / edit / delete) ----------
document.getElementById('taskList').addEventListener('click', e => {
  const id = parseInt(e.target.closest('[data-id]')?.dataset.id);
  if (!id) return;

  if (e.target.closest('.task-check')) {
    toggleDone(id);
  } else if (e.target.closest('.btn-edit')) {
    openEdit(id);
  } else if (e.target.closest('.btn-delete')) {
    deleteTask(id);
  }
});

function toggleDone(id) {
  const t = tasks.find(t => t.id === id);
  if (t) { t.done = !t.done; saveTasks(); render(); }
}

function deleteTask(id) {
  const idx = tasks.findIndex(t => t.id === id);
  if (idx === -1) return;
  trash.push(tasks[idx]);
  tasks.splice(idx, 1);
  saveTasks();
  saveTrash();
  render();
}

// ---------- EDIT MODAL ----------
const modalOverlay = document.getElementById('modalOverlay');
const editInput    = document.getElementById('editInput');

function openEdit(id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;
  editingId       = id;
  editInput.value = t.text;
  modalOverlay.classList.add('show');
  editInput.focus();
}

document.getElementById('cancelEdit').addEventListener('click', closeEdit);
document.getElementById('saveEdit').addEventListener('click', saveEdit);
editInput.addEventListener('keydown', e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') closeEdit(); });
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeEdit(); });

function closeEdit() {
  modalOverlay.classList.remove('show');
  editingId = null;
}
function saveEdit() {
  const text = editInput.value.trim();
  if (!text) return;
  const t = tasks.find(t => t.id === editingId);
  if (t) { t.text = text; saveTasks(); render(); }
  closeEdit();
}

// ---------- FILTER ----------
document.getElementById('filterSelect').addEventListener('change', render);

// ---------- DARK MODE ----------
const darkToggle = document.getElementById('darkToggle');
let dark = localStorage.getItem('organizat_dark') === 'true';

function applyDark() {
  document.body.classList.toggle('dark', dark);
  darkToggle.classList.toggle('on', dark);
}
applyDark();

darkToggle.addEventListener('click', () => {
  dark = !dark;
  localStorage.setItem('organizat_dark', dark);
  applyDark();
});

// ---------- SIDEBAR NAV ----------
document.querySelectorAll('.nav-item').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    document.querySelectorAll('.nav-item').forEach(l => l.classList.remove('active'));
    link.classList.add('active');

    const view = link.dataset.view;

    if (view === 'papelera') {
      openTrash();
    } else if (view === 'completadas') {
      document.getElementById('filterSelect').value = 'completadas';
      render();
    } else if (view === 'todas' || view === 'inicio') {
      document.getElementById('filterSelect').value = 'todas';
      render();
    } else if (view === 'acerca') {
      alert('OrganizaT 🌟\nTu gestor de tareas personal.\n\nHecho con 💜 y mucho café.');
    }
  });
});

// ---------- TRASH MODAL ----------
const trashOverlay = document.getElementById('trashOverlay');
const trashList    = document.getElementById('trashList');

function openTrash() {
  renderTrash();
  trashOverlay.style.display = 'flex';
}
function closeTrashModal() {
  trashOverlay.style.display = 'none';
}

document.getElementById('closeTrash').addEventListener('click', closeTrashModal);
trashOverlay.addEventListener('click', e => { if (e.target === trashOverlay) closeTrashModal(); });

document.getElementById('emptyTrash').addEventListener('click', () => {
  if (confirm('¿Vaciar la papelera permanentemente?')) {
    trash = [];
    saveTrash();
    renderTrash();
  }
});

function renderTrash() {
  trashList.innerHTML = '';
  if (trash.length === 0) {
    trashList.innerHTML = '<li style="padding:12px;text-align:center;color:var(--text-muted)">La papelera está vacía 🌿</li>';
    return;
  }
  trash.forEach((t, idx) => {
    const li = document.createElement('li');
    li.className = 'task-item';
    li.innerHTML = `
      <span class="task-text done" style="flex:1">${escapeHTML(t.text)}</span>
      <div class="task-actions">
        <button class="btn-restore" title="Restaurar" data-idx="${idx}">♻️</button>
        <button class="btn-delete" title="Eliminar permanente" data-idx="${idx}" data-perm="1">🗑️</button>
      </div>
    `;
    trashList.appendChild(li);
  });
}

trashList.addEventListener('click', e => {
  const idx  = parseInt(e.target.closest('[data-idx]')?.dataset.idx);
  const perm = e.target.closest('[data-perm]');
  if (isNaN(idx)) return;

  if (e.target.closest('.btn-restore')) {
    tasks.push({ ...trash[idx], id: nextId() });
    trash.splice(idx, 1);
    saveTasks(); saveTrash();
    render(); renderTrash();
  } else if (perm) {
    trash.splice(idx, 1);
    saveTrash();
    renderTrash();
  }
});

// ---------- INIT ----------
setDate();
render();
