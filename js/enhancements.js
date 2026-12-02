/* SlideSpace — release enhancements. No external APIs or paid services. */
(() => {
  "use strict";

  const settings = document.querySelector(".settings-panel");
  if (!settings || typeof appData === "undefined") return;

  const row = document.createElement("div");
  row.className = "setting-row backup-row";
  row.innerHTML = `
    <div><strong>Резервная копия</strong><p>Сохрани задачи, проекты и заметки в файл или восстанови их позже.</p></div>
    <div class="backup-actions">
      <button class="secondary-button" type="button" id="exportBackup">Скачать копию</button>
      <button class="secondary-button" type="button" id="importBackup">Восстановить</button>
      <input id="backupFile" type="file" accept="application/json,.json" hidden>
    </div>`;
  const resetRow = settings.querySelector("#resetData")?.closest(".setting-row");
  if (resetRow) settings.insertBefore(row, resetRow);
  else settings.append(row);

  const download = (filename, content) => {
    const blob = new Blob([content], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  document.querySelector("#exportBackup").addEventListener("click", () => {
    const backup = {
      app: "SlideSpace",
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      data: {
        tasks: appData.tasks,
        projects: appData.projects,
        notes: appData.notes,
        workspace: appData.workspace
      }
    };
    const stamp = new Date().toISOString().slice(0, 10);
    download(`slidespace-backup-${stamp}.json`, JSON.stringify(backup, null, 2));
    if (typeof showToast === "function") showToast("Резервная копия скачана");
  });

  document.querySelector("#importBackup").addEventListener("click", () => {
    document.querySelector("#backupFile").click();
  });

  window.addEventListener("slidespace:storage-error", () => {
    if (typeof showToast === "function") showToast("Не удалось сохранить данные. Проверь хранилище браузера.");
  });

  document.querySelector("#backupFile").addEventListener("change", async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("Файл больше 5 МБ.");
      const parsed = JSON.parse(await file.text());
      const source = parsed?.data ?? parsed;
      if (!source || !Array.isArray(source.tasks) ||
          !Array.isArray(source.projects) || !Array.isArray(source.notes)) {
        throw new Error("В файле нет корректных списков задач, проектов и заметок.");
      }
      const cleanText = value => String(value ?? "").slice(0, 4000);
      const next = {
        tasks: source.tasks.filter(x => x && typeof x === "object" && x.title).map(x => ({
          id: cleanText(x.id || createId("task")),
          title: cleanText(x.title).slice(0, 80),
          description: cleanText(x.description),
          priority: ["low", "medium", "high"].includes(x.priority) ? x.priority : "medium",
          date: /^\\d{4}-\\d{2}-\\d{2}$/.test(x.date || "") ? x.date : "",
          done: Boolean(x.done),
          createdAt: Number(x.createdAt) || Date.now()
        })),
        projects: source.projects.filter(x => x && typeof x === "object" && x.title).map((x, i) => ({
          id: cleanText(x.id || createId("project")),
          title: cleanText(x.title).slice(0, 80),
          description: cleanText(x.description),
          progress: Math.max(0, Math.min(100, Number(x.progress) || 0)),
          color: Number.isInteger(x.color) ? ((x.color % 3) + 3) % 3 : i % 3
        })),
        notes: source.notes.filter(x => x && typeof x === "object" && x.title).map(x => ({
          id: cleanText(x.id || createId("note")),
          title: cleanText(x.title).slice(0, 80),
          description: cleanText(x.description),
          createdAt: Number(x.createdAt) || Date.now()
        })),
        workspace: cleanText(source.workspace || "Моё пространство").slice(0, 28)
      };
      if (!confirm("Восстановить эту копию? Текущие данные в этом браузере будут заменены.")) return;
      const previousData = appData;
      appData = next;
      if (!saveData()) {
        appData = previousData;
        throw new Error("Браузер не смог сохранить данные. Освободи место в хранилище и попробуй снова.");
      }
      renderAll();
      const workspace = document.querySelector("#workspaceInput");
      if (workspace) workspace.value = appData.workspace;
      if (typeof showToast === "function") showToast("Данные успешно восстановлены");
    } catch (error) {
      console.error("Ошибка импорта SlideSpace:", error);
      alert("Не удалось восстановить копию: " + (error.message || "неизвестная ошибка"));
    } finally {
      event.target.value = "";
    }
  });
})();