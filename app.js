(() => {
  const STORAGE_KEY = "studyflow-tasks-v1";
  const form = document.getElementById("task-form");
  const input = document.getElementById("task-input");
  const priority = document.getElementById("priority");
  const list = document.getElementById("task-list");
  const empty = document.getElementById("empty");
  let tasks = [];
  let filter = "all";

  try { tasks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); }
  catch (_) { tasks = []; }

  const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  const escapeText = value => String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));

  function render() {
    const completed = tasks.filter(t => t.done).length;
    document.getElementById("total").textContent = tasks.length;
    document.getElementById("completed").textContent = completed;
    document.getElementById("remaining").textContent = tasks.length - completed;
    const visible = tasks.filter(t => filter === "all" || (filter === "active" && !t.done) || (filter === "completed" && t.done));
    list.innerHTML = visible.map(t => `
      <li class="task ${t.done ? "done" : ""}" data-id="${t.id}">
        <input type="checkbox" aria-label="Mark task complete" ${t.done ? "checked" : ""}>
        <span class="task-name">${escapeText(t.name)}</span>
        <span class="priority ${t.priority}">${t.priority}</span>
        <button class="delete" type="button" aria-label="Delete task">×</button>
      </li>`).join("");
    empty.hidden = visible.length > 0;
    empty.textContent = tasks.length === 0 ? "No tasks here yet. Add your first task above." : "No tasks match this filter.";
    document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b.dataset.filter === filter));
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) return;
    tasks.unshift({ id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())), name, priority: priority.value, done: false });
    input.value = "";
    save(); render(); input.focus();
  });

  list.addEventListener("change", event => {
    if (!event.target.matches('input[type="checkbox"]')) return;
    const id = event.target.closest(".task").dataset.id;
    tasks = tasks.map(t => t.id === id ? {...t, done: event.target.checked} : t);
    save(); render();
  });
  list.addEventListener("click", event => {
    if (!event.target.matches(".delete")) return;
    const id = event.target.closest(".task").dataset.id;
    tasks = tasks.filter(t => t.id !== id);
    save(); render();
  });
  document.querySelectorAll(".filter").forEach(b => b.addEventListener("click", () => { filter = b.dataset.filter; render(); }));
  document.getElementById("clear-completed").addEventListener("click", () => {
    tasks = tasks.filter(t => !t.done); save(); render();
  });
  document.getElementById("today").textContent = new Intl.DateTimeFormat(undefined, {weekday:"short", month:"short", day:"numeric"}).format(new Date());
  render();
})();
