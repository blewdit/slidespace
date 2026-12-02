const $ = selector => document.querySelector(selector);
const todayISO = () => {
  const date = new Date();
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
let modalType = "task";
let editingId = null;
let calendarDate = new Date();

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[char]));
}
function formatDate(value) {
  if (!value) return "Без срока";
  return new Date(value + "T00:00:00").toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}
function priorityLabel(priority) {
  return ({ high: "Высокий приоритет", medium: "Средний приоритет", low: "Низкий приоритет" })[priority] || "Средний приоритет";
}
function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2300);
}
function updateDate() {
  $("#currentDate").textContent = new Date().toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
}
function renderStats() {
  const total = appData.tasks.length;
  const done = appData.tasks.filter(task => task.done).length;
  const progress = total ? Math.round(done / total * 100) : 0;
  $("#statTotal").textContent = total;
  $("#statDone").textContent = done;
  $("#statProjects").textContent = appData.projects.length;
  $("#statProgress").textContent = progress + "%";
  $("#progressBar").style.width = progress + "%";
  $("#navTaskCount").textContent = appData.tasks.filter(task => !task.done).length;
  $("#profileName").textContent = appData.workspace || "Моё пространство";
  $("#workspaceInput").value = appData.workspace || "";
}
function taskMarkup(task) {
  const status = task.done ? "Выполнено" : task.priority === "high" ? "Важно" : "В процессе";
  return `<div class="task" data-task-id="${escapeHTML(task.id)}">
    <button class="task-check ${task.done ? "checked" : ""}" data-action="toggle-task" data-id="${escapeHTML(task.id)}" aria-label="${task.done ? "Вернуть задачу" : "Выполнить задачу"}">${task.done ? "✓" : ""}</button>
    <div class="task-copy"><strong style="${task.done ? "text-decoration:line-through;color:#777b8a" : ""}">${escapeHTML(task.title)}</strong><small>${escapeHTML(task.description || priorityLabel(task.priority))} · ${formatDate(task.date)}</small></div>
    <span class="task-status ${task.done ? "completed" : task.priority === "low" ? "pending" : ""}">${status}</span>
    <div class="task-actions"><button class="tiny-action" data-action="edit-task" data-id="${escapeHTML(task.id)}" aria-label="Редактировать">✎</button><button class="tiny-action" data-action="delete-task" data-id="${escapeHTML(task.id)}" aria-label="Удалить">×</button></div>
  </div>`;
}
function emptyMarkup(icon, title, description) {
  return `<div class="empty-state"><div class="empty-icon">${icon}</div><strong>${title}</strong><p>${description}</p></div>`;
}
function renderTasks() {
  const query = ($("#taskSearch")?.value || "").trim().toLowerCase();
  const filter = $("#taskFilter")?.value || "all";
  let tasks = [...appData.tasks].filter(task => task.title.toLowerCase().includes(query) || (task.description || "").toLowerCase().includes(query));
  if (filter === "active") tasks = tasks.filter(task => !task.done);
  if (filter === "done") tasks = tasks.filter(task => task.done);
  tasks.sort((a, b) => Number(a.done) - Number(b.done) || (a.date || "9999").localeCompare(b.date || "9999"));
  $("#allTasks").innerHTML = tasks.length ? tasks.map(taskMarkup).join("") : emptyMarkup("☑", "Здесь пока пусто", "Добавь задачу или измени фильтр.");
  $("#taskCount").textContent = `${tasks.length} ${tasks.length === 1 ? "задача" : tasks.length < 5 ? "задачи" : "задач"}`;
  $("#taskListTitle").textContent = filter === "active" ? "Активные задачи" : filter === "done" ? "Выполненные задачи" : "Все задачи";
  const recent = [...appData.tasks].sort((a,b) => Number(a.done)-Number(b.done)).slice(0,4);
  $("#dashboardTasks").innerHTML = recent.length ? recent.map(taskMarkup).join("") : emptyMarkup("✦", "Пока нет задач", "Добавь первую задачу — и начнём!");
  renderStats();
}
function renderProjects() {
  const cards = appData.projects.map((project, index) => `<article class="project-card">
    <div class="project-card-top"><div class="project-symbol symbol-${project.color ?? index % 3}">${escapeHTML(project.title.slice(0,1).toUpperCase())}</div><div class="card-controls"><button class="tiny-action" data-action="edit-project" data-id="${escapeHTML(project.id)}" aria-label="Редактировать проект">✎</button><button class="card-delete" data-action="delete-project" data-id="${escapeHTML(project.id)}" aria-label="Удалить проект">×</button></div></div>
    <h3>${escapeHTML(project.title)}</h3><p>${escapeHTML(project.description || "У этого проекта пока нет описания.")}</p>
    <div class="progress-track"><span style="width:${Math.max(0,Math.min(100,Number(project.progress)||0))}%"></span></div>
    <div class="project-card-footer"><span>Прогресс</span><strong>${Math.max(0,Math.min(100,Number(project.progress)||0))}%</strong></div>
  </article>`).join("");
  $("#projectGrid").innerHTML = cards || emptyMarkup("▦", "Проектов пока нет", "Создай проект, чтобы собрать связанные задачи в одном месте.");
  $("#dashboardProjects").innerHTML = appData.projects.length ? appData.projects.slice(0,4).map((p,i) => `<div class="mini-project"><div class="project-symbol symbol-${p.color ?? i%3}">${escapeHTML(p.title.slice(0,1).toUpperCase())}</div><div class="mini-project-copy"><strong>${escapeHTML(p.title)}</strong><small>${escapeHTML(p.description || "Новый проект")}</small></div><span class="mini-progress">${p.progress || 0}%</span></div>`).join("") : emptyMarkup("✦", "Добавь первый проект", "Твои идеи будут здесь.");
  renderStats();
}
function renderNotes() {
  $("#notesGrid").innerHTML = appData.notes.length ? [...appData.notes].sort((a,b)=>b.createdAt-a.createdAt).map(note => `<article class="note-card"><div class="project-card-top"><span class="note-date">${new Date(note.createdAt).toLocaleDateString("ru-RU",{day:"numeric",month:"long"})}</span><div class="card-controls"><button class="tiny-action" data-action="edit-note" data-id="${escapeHTML(note.id)}" aria-label="Редактировать заметку">✎</button><button class="card-delete" data-action="delete-note" data-id="${escapeHTML(note.id)}" aria-label="Удалить заметку">×</button></div></div><h3>${escapeHTML(note.title)}</h3><p>${escapeHTML(note.description)}</p></article>`).join("") : emptyMarkup("▤", "Заметок пока нет", "Сохрани здесь свою первую мысль.");
}
function openModal(type, id = null) {
  modalType = type; editingId = id;
  const item = id ? (type === "task" ? appData.tasks : type === "project" ? appData.projects : appData.notes).find(entry => entry.id === id) : null;
  const titles = { task: item ? "Редактировать задачу" : "Новая задача", project: item ? "Редактировать проект" : "Новый проект", note: item ? "Редактировать заметку" : "Новая заметка" };
  $("#modalTitle").textContent = titles[type];
  $("#modalEyebrow").textContent = type === "task" ? "ПЛАНИРОВАНИЕ" : type === "project" ? "НОВЫЙ ПРОЕКТ" : "МЫСЛИ И ИДЕИ";
  $("#titleLabel").textContent = type === "task" ? "Название задачи" : type === "project" ? "Название проекта" : "Заголовок заметки";
  $("#itemTitle").value = item?.title || "";
  $("#itemDescription").value = item?.description || "";
  $("#itemDescription").placeholder = type === "task" ? "Дополнительные детали..." : type === "project" ? "Кратко опиши проект..." : "Запиши свою мысль...";
  $("#descriptionField").classList.toggle("hidden", type === "task" && false);
  $("#taskOptions").classList.toggle("hidden", type !== "task");
  $("#itemPriority").value = item?.priority || "medium";
  $("#itemDate").value = item?.date || "";
  $("#modalBackdrop").classList.add("open");
  $("#modalBackdrop").setAttribute("aria-hidden", "false");
  setTimeout(() => $("#itemTitle").focus(), 50);
}
function closeModal() {
  $("#modalBackdrop").classList.remove("open");
  $("#modalBackdrop").setAttribute("aria-hidden", "true");
  $("#itemForm").reset(); editingId = null;
}
function saveItem(event) {
  event.preventDefault();
  const title = $("#itemTitle").value.trim();
  if (!title) return;
  const description = $("#itemDescription").value.trim();
  if (modalType === "task") {
    const values = { title, description, priority: $("#itemPriority").value, date: $("#itemDate").value };
    if (editingId) Object.assign(appData.tasks.find(item => item.id === editingId), values);
    else appData.tasks.unshift({ id: createId("task"), ...values, done: false, createdAt: Date.now() });
  } else if (modalType === "project") {
    const values = { title, description, progress: 0, color: appData.projects.length % 3 };
    if (editingId) Object.assign(appData.projects.find(item => item.id === editingId), { title, description });
    else appData.projects.unshift({ id: createId("project"), ...values });
  } else {
    const values = { title, description, createdAt: Date.now() };
    if (editingId) Object.assign(appData.notes.find(item => item.id === editingId), values);
    else appData.notes.unshift({ id: createId("note"), ...values });
  }
  const wasEditing = Boolean(editingId);\n  saveData(); closeModal(); renderAll(); showToast(wasEditing ? "Изменения сохранены" : "Добавлено!");
}
function renderCalendar() {
  const year = calendarDate.getFullYear(), month = calendarDate.getMonth();
  $("#calendarMonth").textContent = calendarDate.toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
  const firstDay = new Date(year, month, 1);
  const offset = (firstDay.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const prevDays = new Date(year, month, 0).getDate();
  const weekdays = ["Пн","Вт","Ср","Чт","Пт","Сб","Вс"];
  let html = weekdays.map(day => `<div class="calendar-cell weekday">${day}</div>`).join("");
  const today = todayISO();
  for (let i=0;i<42;i++) {
    let day, date, muted = false;
    if (i < offset) { day = prevDays - offset + i + 1; date = new Date(year, month-1, day); muted = true; }
    else if (i >= offset + days) { day = i - offset - days + 1; date = new Date(year, month+1, day); muted = true; }
    else { day = i-offset+1; date = new Date(year, month, day); }
    const iso = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
    const hasEvents = appData.tasks.some(task => task.date === iso);
    html += `<div class="calendar-cell ${muted ? "muted" : ""} ${iso===today ? "today" : ""} ${hasEvents ? "has-events" : ""}">${day}</div>`;
  }
  $("#calendarGrid").innerHTML = html;
  const upcoming = appData.tasks.filter(task => task.date && task.date >= todayISO()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5);
  $("#upcomingTasks").innerHTML = upcoming.length ? upcoming.map(taskMarkup).join("") : emptyMarkup("⌁", "Планов пока нет", "Добавь задачу со сроком — она появится здесь.");
}
function renderAll() { renderTasks(); renderProjects(); renderNotes(); renderCalendar(); }
document.addEventListener("click", event => {
  const action = event.target.closest("[data-action]");
  if (!action) return;
  const { action: name, id } = action.dataset;
  if (name === "add-task") openModal("task");
  if (name === "add-project") openModal("project");
  if (name === "add-note") openModal("note");
  if (name === "toggle-task") {
    const task = appData.tasks.find(item => item.id === id);
    if (task) { task.done = !task.done; saveData(); renderAll(); }
  }
  if (name === "edit-task") openModal("task", id);\n  if (name === "edit-project") openModal("project", id);\n  if (name === "edit-note") openModal("note", id);
  if (name === "delete-task" && confirm("Удалить эту задачу?")) { appData.tasks = appData.tasks.filter(item => item.id !== id); saveData(); renderAll(); showToast("Задача удалена"); }
  if (name === "delete-project" && confirm("Удалить этот проект?")) { appData.projects = appData.projects.filter(item => item.id !== id); saveData(); renderAll(); showToast("Проект удалён"); }
  if (name === "delete-note" && confirm("Удалить эту заметку?")) { appData.notes = appData.notes.filter(item => item.id !== id); saveData(); renderAll(); showToast("Заметка удалена"); }
});
document.addEventListener("click", event => {
  if (event.target.closest("#quickAdd")) openModal("task");
  if (event.target.closest("#closeModal") || event.target.closest("#cancelModal")) closeModal();
  if (event.target === $("#modalBackdrop")) closeModal();
  if (event.target.closest("#mobileMenu")) $("#sidebar").classList.toggle("open");
  if (event.target.closest("#prevMonth")) { calendarDate.setMonth(calendarDate.getMonth()-1); renderCalendar(); }
  if (event.target.closest("#nextMonth")) { calendarDate.setMonth(calendarDate.getMonth()+1); renderCalendar(); }
});
$("#itemForm").addEventListener("submit", saveItem);
$("#taskSearch").addEventListener("input", renderTasks);
$("#taskFilter").addEventListener("change", renderTasks);
$("#workspaceInput").addEventListener("change", event => { appData.workspace = event.target.value.trim() || "Моё пространство"; saveData(); renderStats(); showToast("Название обновлено"); });
$("#resetData").addEventListener("click", () => {
  if (!confirm("Точно сбросить все задачи, проекты и заметки? Это действие нельзя отменить.")) return;
  appData = { tasks: [], projects: [], notes: [], workspace: "Моё пространство" };
  saveData(); renderAll(); showToast("Данные сброшены");
});
document.addEventListener("keydown", event => { if (event.key === "Escape") closeModal(); });
updateDate();
renderAll();


function assistantReply(rawQuestion) {
  const question = rawQuestion.toLowerCase();
  const today = todayISO();
  const active = appData.tasks.filter(task => !task.done);
  const overdue = active.filter(task => task.date && task.date < today);
  const dueToday = active.filter(task => task.date === today);
  const upcoming = active.filter(task => task.date && task.date > today).sort((a,b) => a.date.localeCompare(b.date));
  const high = active.filter(task => task.priority === "high");
  const taskLine = task => "• " + task.title + (task.date ? " — " + formatDate(task.date) : " — без срока");
  if (/просроч|опозд|долг/.test(question)) {
    return overdue.length ? "Вот задачи, срок которых уже прошёл:\n" + overdue.map(taskLine).join("\n") + "\n\nНачни с самой важной и при необходимости перенеси срок." : "Просроченных активных задач нет. Отлично — можно сосредоточиться на текущих планах.";
  }
  if (/проект|прогресс/.test(question)) {
    return appData.projects.length ? "Текущие проекты:\n" + appData.projects.map(p => "• " + p.title + " — " + (Number(p.progress)||0) + "%").join("\n") + "\n\nВыбери один проект и определи следующий конкретный шаг." : "Пока проектов нет. Создай первый проект, чтобы собрать связанные задачи вместе.";
  }
  if (/сегодня|план на день|план на сегодня/.test(question)) {
    const list = [...high, ...dueToday.filter(t => !high.includes(t))].slice(0,5);
    return "План на сегодня:\n" + (list.length ? list.map(taskLine).join("\n") : "• Выбери одну небольшую задачу и выдели время на её выполнение.") + (overdue.length ? "\n\nТакже обрати внимание на просроченные задачи: " + overdue.length + "." : "") + "\n\nНе перегружай день: лучше выполнить несколько важных дел, чем составить нереалистичный список.";
  }
  if (/перв|важн|приоритет|сроч/.test(question)) {
    const ranked = [...high, ...dueToday.filter(t => !high.includes(t)), ...active.filter(t => t.priority !== "high" && t.date !== today && !overdue.includes(t))];
    return ranked.length ? "Я бы начал в таком порядке:\n" + ranked.slice(0,5).map((t,i) => (i+1)+". "+taskLine(t)+(t.priority==="high"?" [высокий приоритет]":"")).join("\n") + "\n\nЭто подсказка по срокам и приоритетам — окончательный выбор за тобой." : "Активных задач пока нет. Отличный момент добавить следующую цель.";
  }
  if (/задач|дела|сколько/.test(question)) {
    return "Сейчас у тебя " + active.length + " активных задач, " + appData.tasks.filter(t=>t.done).length + " выполненных и " + overdue.length + " просроченных. " + (upcoming.length ? "Ближайшая по сроку: " + upcoming[0].title + "." : "Задач с будущим сроком нет.");
  }
  if (/привет|здравств|хай/.test(question)) return "Привет! Я локальный помощник SlideSpace. Могу разобрать приоритеты, сроки, проекты и помочь составить план.";
  return "Я пока умею анализировать задачи и проекты по простым правилам. Попробуй спросить: «Что сделать в первую очередь?», «Покажи просроченные задачи», «Составь план на сегодня» или «Как продвигаются проекты?»";
}
function addAssistantMessage(text, kind) {
  const item = document.createElement("div");
  item.className = "assistant-message " + (kind === "user" ? "assistant-message-user" : "assistant-message-bot");
  const label = document.createElement("strong");
  label.textContent = kind === "user" ? "Ты" : "Space Assistant";
  const body = document.createElement("p");
  body.textContent = text;
  item.append(label, body);
  $("#assistantMessages").append(item);
  item.scrollIntoView({ behavior: "smooth", block: "nearest" });
}
function askAssistant(text) {
  const question = String(text || "").trim();
  if (!question) return;
  addAssistantMessage(question, "user");
  addAssistantMessage(assistantReply(question), "bot");
}

$("#assistantForm")?.addEventListener("submit", event => {
  event.preventDefault();
  const input = $("#assistantInput");
  askAssistant(input.value);
  input.value = "";
  input.focus();
});
document.addEventListener("click", event => {
  const prompt = event.target.closest("[data-assistant-prompt]");
  if (prompt) askAssistant(prompt.dataset.assistantPrompt);
});
