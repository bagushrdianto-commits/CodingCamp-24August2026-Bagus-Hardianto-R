/* =========================================================
   Life Dashboard — app.js
   Single JS file. Vanilla JS only. Uses LocalStorage.
   Sections:  1. Greeting & Clock
              2. Focus Timer
              3. To-Do List
              4. Quick Links
   ========================================================= */

/* =========================================================
   1. GREETING & CLOCK
   ========================================================= */

const elTime     = document.getElementById('current-time');
const elDate     = document.getElementById('current-date');
const elGreeting = document.getElementById('greeting');

/**
 * Returns a greeting string based on the current hour.
 * @param {number} hour - 0..23
 * @returns {string}
 */
function getGreeting(hour) {
  if (hour >= 5  && hour < 12) return '☀️ Good Morning!';
  if (hour >= 12 && hour < 17) return '🌤 Good Afternoon!';
  if (hour >= 17 && hour < 21) return '🌆 Good Evening!';
  return '🌙 Good Night!';
}

/** Formats a number as two-digit string (e.g. 9 → "09"). */
function pad(n) {
  return String(n).padStart(2, '0');
}

/** Updates the clock and greeting every second. */
function updateClock() {
  const now  = new Date();
  const h    = now.getHours();
  const m    = now.getMinutes();
  const s    = now.getSeconds();

  elTime.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;

  const days   = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const months = ['January','February','March','April','May','June',
                  'July','August','September','October','November','December'];
  elDate.textContent = `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;

  elGreeting.textContent = getGreeting(h);
}

updateClock();
setInterval(updateClock, 1000);


/* =========================================================
   2. FOCUS TIMER
   ========================================================= */

const TIMER_DURATION = 25 * 60; // 25 minutes in seconds

const elTimerDisplay = document.getElementById('timer-display');
const elTimerLabel   = document.getElementById('timer-label');
const btnStart       = document.getElementById('timer-start');
const btnStop        = document.getElementById('timer-stop');
const btnReset       = document.getElementById('timer-reset');

let timerInterval  = null;
let timerRemaining = TIMER_DURATION;
let timerRunning   = false;

/** Renders the current timer value to the display. */
function renderTimer() {
  const mins = Math.floor(timerRemaining / 60);
  const secs = timerRemaining % 60;
  elTimerDisplay.textContent = `${pad(mins)}:${pad(secs)}`;
}

/** Tick — called every second while timer is running. */
function timerTick() {
  if (timerRemaining <= 0) {
    clearInterval(timerInterval);
    timerInterval = null;
    timerRunning  = false;
    renderTimer();
    elTimerDisplay.classList.remove('running');
    elTimerDisplay.classList.add('finished');
    elTimerLabel.textContent = '🎉 Session complete! Take a break.';
    btnStart.disabled = true;
    return;
  }
  timerRemaining--;
  renderTimer();

  // Update label with encouraging messages
  const mins = Math.floor(timerRemaining / 60);
  if (timerRemaining === 0) return;
  elTimerLabel.textContent = timerRemaining <= 60
    ? `⚡ ${timerRemaining}s left — keep going!`
    : `🔥 ${mins} min${mins !== 1 ? 's' : ''} remaining`;
}

btnStart.addEventListener('click', () => {
  if (timerRunning || timerRemaining <= 0) return;
  timerRunning = true;
  elTimerDisplay.classList.add('running');
  elTimerDisplay.classList.remove('finished');
  elTimerLabel.textContent = '🔥 Focus mode active…';
  timerInterval = setInterval(timerTick, 1000);
  btnStart.disabled = true;
});

btnStop.addEventListener('click', () => {
  if (!timerRunning) return;
  clearInterval(timerInterval);
  timerInterval = null;
  timerRunning  = false;
  elTimerDisplay.classList.remove('running');
  elTimerLabel.textContent = 'Paused — click Start to resume';
  btnStart.disabled = false;
});

btnReset.addEventListener('click', () => {
  clearInterval(timerInterval);
  timerInterval  = null;
  timerRunning   = false;
  timerRemaining = TIMER_DURATION;
  renderTimer();
  elTimerDisplay.classList.remove('running', 'finished');
  elTimerLabel.textContent = 'Ready to focus';
  btnStart.disabled = false;
});

renderTimer();


/* =========================================================
   3. TO-DO LIST
   ========================================================= */

const LS_TODOS_KEY = 'lifedashboard_todos';

const elTodoInput    = document.getElementById('todo-input');
const btnTodoAdd     = document.getElementById('todo-add');
const elTodoList     = document.getElementById('todo-list');
const elTodoCount    = document.getElementById('todo-count');
const btnClearDone   = document.getElementById('todo-clear-done');

// Modal elements
const elModalOverlay = document.getElementById('modal-overlay');
const elModalInput   = document.getElementById('modal-input');
const btnModalSave   = document.getElementById('modal-save');
const btnModalCancel = document.getElementById('modal-cancel');

let todos = [];           // Array of { id, text, done }
let editingTodoId = null; // ID of task currently being edited

/** Loads todos from LocalStorage. */
function loadTodos() {
  try {
    todos = JSON.parse(localStorage.getItem(LS_TODOS_KEY)) || [];
  } catch {
    todos = [];
  }
}

/** Persists todos to LocalStorage. */
function saveTodos() {
  localStorage.setItem(LS_TODOS_KEY, JSON.stringify(todos));
}

/** Generates a simple unique ID. */
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

/** Re-renders the full to-do list from the todos array. */
function renderTodos() {
  elTodoList.innerHTML = '';

  if (todos.length === 0) {
    elTodoList.innerHTML = '<li class="todo-empty">No tasks yet — add one above!</li>';
    elTodoCount.textContent = '0 tasks';
    return;
  }

  todos.forEach(todo => {
    const li = document.createElement('li');
    li.className = 'todo-item' + (todo.done ? ' done' : '');
    li.dataset.id = todo.id;

    // Checkbox
    const checkbox = document.createElement('div');
    checkbox.className  = 'todo-checkbox';
    checkbox.title      = todo.done ? 'Mark as pending' : 'Mark as done';
    checkbox.setAttribute('role', 'checkbox');
    checkbox.setAttribute('aria-checked', todo.done ? 'true' : 'false');
    checkbox.setAttribute('tabindex', '0');
    if (todo.done) checkbox.textContent = '✓';

    checkbox.addEventListener('click', () => toggleTodo(todo.id));
    checkbox.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleTodo(todo.id); }
    });

    // Text
    const span = document.createElement('span');
    span.className   = 'todo-text';
    span.textContent = todo.text;

    // Action buttons
    const actions = document.createElement('div');
    actions.className = 'todo-actions';

    const btnEdit = document.createElement('button');
    btnEdit.className   = 'btn-icon';
    btnEdit.textContent = '✏️';
    btnEdit.title       = 'Edit task';
    btnEdit.setAttribute('aria-label', 'Edit task');
    btnEdit.addEventListener('click', () => openEditModal(todo.id));

    const btnDelete = document.createElement('button');
    btnDelete.className   = 'btn-icon danger';
    btnDelete.textContent = '🗑';
    btnDelete.title       = 'Delete task';
    btnDelete.setAttribute('aria-label', 'Delete task');
    btnDelete.addEventListener('click', () => deleteTodo(todo.id));

    actions.appendChild(btnEdit);
    actions.appendChild(btnDelete);

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(actions);
    elTodoList.appendChild(li);
  });

  const total = todos.length;
  const done  = todos.filter(t => t.done).length;
  elTodoCount.textContent = `${done}/${total} done`;
}

/** Adds a new task. */
function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return;
  todos.push({ id: genId(), text: trimmed, done: false });
  saveTodos();
  renderTodos();
}

/** Toggles done state of a task. */
function toggleTodo(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  todo.done = !todo.done;
  saveTodos();
  renderTodos();
}

/** Deletes a task by ID. */
function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  saveTodos();
  renderTodos();
}

/** Opens the edit modal for a task. */
function openEditModal(id) {
  const todo = todos.find(t => t.id === id);
  if (!todo) return;
  editingTodoId        = id;
  elModalInput.value   = todo.text;
  elModalOverlay.classList.add('active');
  elModalOverlay.setAttribute('aria-hidden', 'false');
  elModalInput.focus();
  elModalInput.select();
}

/** Closes the edit modal. */
function closeModal() {
  editingTodoId = null;
  elModalOverlay.classList.remove('active');
  elModalOverlay.setAttribute('aria-hidden', 'true');
  elModalInput.value = '';
}

/** Saves the edited task text. */
function saveEdit() {
  const trimmed = elModalInput.value.trim();
  if (!trimmed || !editingTodoId) { closeModal(); return; }
  const todo = todos.find(t => t.id === editingTodoId);
  if (todo) {
    todo.text = trimmed;
    saveTodos();
    renderTodos();
  }
  closeModal();
}

// Add button & Enter key
btnTodoAdd.addEventListener('click', () => {
  addTodo(elTodoInput.value);
  elTodoInput.value = '';
  elTodoInput.focus();
});

elTodoInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    addTodo(elTodoInput.value);
    elTodoInput.value = '';
  }
});

// Clear done tasks
btnClearDone.addEventListener('click', () => {
  todos = todos.filter(t => !t.done);
  saveTodos();
  renderTodos();
});

// Modal events
btnModalSave.addEventListener('click', saveEdit);
btnModalCancel.addEventListener('click', closeModal);
elModalInput.addEventListener('keydown', e => {
  if (e.key === 'Enter')  saveEdit();
  if (e.key === 'Escape') closeModal();
});
elModalOverlay.addEventListener('click', e => {
  if (e.target === elModalOverlay) closeModal();
});

loadTodos();
renderTodos();


/* =========================================================
   4. QUICK LINKS
   ========================================================= */

const LS_LINKS_KEY = 'lifedashboard_links';

const elLinkName  = document.getElementById('link-name-input');
const elLinkUrl   = document.getElementById('link-url-input');
const btnLinkAdd  = document.getElementById('link-add');
const elLinksGrid = document.getElementById('links-grid');

let links = []; // Array of { id, name, url }

/** Loads links from LocalStorage. */
function loadLinks() {
  try {
    links = JSON.parse(localStorage.getItem(LS_LINKS_KEY)) || [];
  } catch {
    links = [];
  }
}

/** Persists links to LocalStorage. */
function saveLinks() {
  localStorage.setItem(LS_LINKS_KEY, JSON.stringify(links));
}

/**
 * Ensures a URL has a protocol prefix.
 * @param {string} url
 * @returns {string}
 */
function normalizeUrl(url) {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) return 'https://' + trimmed;
  return trimmed;
}

/** Re-renders all quick link chips. */
function renderLinks() {
  elLinksGrid.innerHTML = '';

  if (links.length === 0) {
    elLinksGrid.innerHTML = '<span class="links-empty">No links yet — add your favourite sites!</span>';
    return;
  }

  links.forEach(link => {
    const chip = document.createElement('div');
    chip.className = 'link-chip';

    // Favicon
    const favicon = document.createElement('img');
    try {
      const domain = new URL(link.url).hostname;
      favicon.src    = `https://www.google.com/s2/favicons?sz=16&domain=${domain}`;
    } catch {
      favicon.src = '';
    }
    favicon.width  = 16;
    favicon.height = 16;
    favicon.alt    = '';
    favicon.style.borderRadius = '3px';
    favicon.onerror = () => { favicon.style.display = 'none'; };

    // Label (opens link)
    const label = document.createElement('a');
    label.className  = 'link-label';
    label.href       = link.url;
    label.target     = '_blank';
    label.rel        = 'noopener noreferrer';
    label.textContent = link.name;
    label.style.color          = 'inherit';
    label.style.textDecoration = 'none';

    // Delete button
    const delBtn = document.createElement('button');
    delBtn.className   = 'link-delete';
    delBtn.textContent = '×';
    delBtn.title       = 'Remove link';
    delBtn.setAttribute('aria-label', `Remove ${link.name}`);
    delBtn.addEventListener('click', e => {
      e.stopPropagation();
      deleteLink(link.id);
    });

    chip.appendChild(favicon);
    chip.appendChild(label);
    chip.appendChild(delBtn);
    elLinksGrid.appendChild(chip);
  });
}

/** Adds a new quick link. */
function addLink(name, url) {
  const trimName = name.trim();
  const normUrl  = normalizeUrl(url);
  if (!trimName || !normUrl) return false;

  // Basic URL validation
  try { new URL(normUrl); } catch { return false; }

  links.push({ id: genId(), name: trimName, url: normUrl });
  saveLinks();
  renderLinks();
  return true;
}

/** Deletes a link by ID. */
function deleteLink(id) {
  links = links.filter(l => l.id !== id);
  saveLinks();
  renderLinks();
}

btnLinkAdd.addEventListener('click', () => {
  const ok = addLink(elLinkName.value, elLinkUrl.value);
  if (ok) {
    elLinkName.value = '';
    elLinkUrl.value  = '';
    elLinkName.focus();
  } else {
    // Shake the url input to signal error
    elLinkUrl.style.borderColor = '#ff5c5c';
    setTimeout(() => { elLinkUrl.style.borderColor = ''; }, 1200);
    elLinkUrl.focus();
  }
});

elLinkUrl.addEventListener('keydown', e => {
  if (e.key === 'Enter') btnLinkAdd.click();
});

loadLinks();
renderLinks();
