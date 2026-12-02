const STORAGE_KEY = "slidespace_data_v1";

const defaultData = {
  tasks: [
    { id: "t1", title: "Продумать главную страницу", description: "Определить основные блоки интерфейса.", priority: "high", date: "", done: false, createdAt: Date.now() },
    { id: "t2", title: "Изучить JavaScript", description: "Повторить основы и поработать с DOM.", priority: "medium", date: "", done: false, createdAt: Date.now() },
    { id: "t3", title: "Записать идеи для проекта", description: "", priority: "low", date: "", done: true, createdAt: Date.now() }
  ],
  projects: [
    { id: "p1", title: "SlideSpace", description: "Личное пространство для задач, идей и планов.", progress: 35, color: 0 },
    { id: "p2", title: "Веб-разработка", description: "Изучение HTML, CSS и JavaScript.", progress: 60, color: 1 },
    { id: "p3", title: "Игровой проект", description: "Небольшая игра на C# для практики.", progress: 20, color: 2 }
  ],
  notes: [
    { id: "n1", title: "Идеи для SlideSpace", description: "Добавить быстрый поиск, фильтры задач и удобный календарь.", createdAt: Date.now() },
    { id: "n2", title: "Что изучить", description: "JavaScript: события, массивы, объекты, localStorage.", createdAt: Date.now() }
  ],
  workspace: "Моё пространство"
};

function cloneDefaults() {
  return JSON.parse(JSON.stringify(defaultData));
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return cloneDefaults();
    const parsed = JSON.parse(saved);
    const validItems = value => Array.isArray(value)
      ? value.filter(item => item && typeof item === "object" && typeof item.title === "string")
      : [];
    return {
      tasks: validItems(parsed.tasks).map(task => ({
        ...task,
        id: String(task.id || createId("task")),
        title: task.title.slice(0, 80),
        description: String(task.description || ""),
        priority: ["low", "medium", "high"].includes(task.priority) ? task.priority : "medium",
        date: /^\\d{4}-\\d{2}-\\d{2}$/.test(task.date || "") ? task.date : "",
        done: Boolean(task.done)
      })),
      projects: validItems(parsed.projects).map((project, index) => ({
        ...project,
        id: String(project.id || createId("project")),
        title: project.title.slice(0, 80),
        description: String(project.description || ""),
        progress: Math.max(0, Math.min(100, Number(project.progress) || 0)),
        color: Number.isInteger(project.color) ? ((project.color % 3) + 3) % 3 : index % 3
      })),
      notes: validItems(parsed.notes).map(note => ({
        ...note,
        id: String(note.id || createId("note")),
        title: note.title.slice(0, 80),
        description: String(note.description || ""),
        createdAt: Number(note.createdAt) || Date.now()
      })),
      workspace: typeof parsed.workspace === "string" ? parsed.workspace.slice(0, 28) : "Моё пространство"
    };
  } catch (error) {
    console.warn("Не удалось прочитать сохранённые данные:", error);
    return cloneDefaults();
  }
}

let appData = loadData();

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    return true;
  } catch (error) {
    console.error("Не удалось сохранить данные SlideSpace:", error);
    window.dispatchEvent(new CustomEvent("slidespace:storage-error"));
    return false;
  }
}

function createId(prefix) {
  return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
