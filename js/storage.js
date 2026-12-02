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
    return {
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      workspace: typeof parsed.workspace === "string" ? parsed.workspace : "Моё пространство"
    };
  } catch (error) {
    console.warn("Не удалось прочитать сохранённые данные:", error);
    return cloneDefaults();
  }
}

let appData = loadData();

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
}

function createId(prefix) {
  return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
