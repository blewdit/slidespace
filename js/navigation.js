const pageNames = {
  dashboard: "Главная",
  tasks: "Задачи",
  projects: "Проекты",
  notes: "Заметки",
  calendar: "Календарь",\n  assistant: "Помощник",
  settings: "Настройки"
};

function showPage(pageName) {
  if (!pageNames[pageName]) return;
  document.querySelectorAll(".page").forEach(page => page.classList.remove("active"));
  const target = document.getElementById("page-" + pageName);
  if (target) target.classList.add("active");

  document.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageName);
  });

  document.getElementById("breadcrumbCurrent").textContent = pageNames[pageName];
  document.getElementById("sidebar").classList.remove("open");
  if (pageName === "calendar") renderCalendar();
  if (pageName === "tasks") renderTasks();
}

document.addEventListener("click", event => {
  const pageButton = event.target.closest("[data-page]");
  if (pageButton) {
    event.preventDefault();
    showPage(pageButton.dataset.page);
  }
});
