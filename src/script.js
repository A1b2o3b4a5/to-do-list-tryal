let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
  let completedTasks = JSON.parse(localStorage.getItem('completedTasks')) || [];
  let currentUrgency = "medium";
  let currentFilter = "all";
  let editingTaskId = null;

  const urgencyBtns = document.querySelectorAll('.urgency-btn');
  urgencyBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      urgencyBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentUrgency = btn.dataset.level;
    });
  });

  const urgencyOrder = { urgent: 1, medium: 2, "non-urgent": 3 };

  const taskForm = document.getElementById('taskForm');
  const taskList = document.getElementById('taskList');
  const searchInput = document.getElementById('searchInput');
  const searchDropdown = document.getElementById('searchDropdown');

  taskForm.addEventListener('submit', e => {
    e.preventDefault();
    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDescription').value.trim();
    if (!title) return;

    if (editingTaskId) {
      // Update existing task
      let task = tasks.find(t => t.id === editingTaskId);
      if (!task) task = completedTasks.find(t => t.id === editingTaskId);
      if (task) {
        task.title = title;
        task.description = description;
        task.urgency = currentUrgency;
      }
      editingTaskId = null;
      document.querySelector("#taskForm button[type=submit]").textContent = "Add Task";
    } else {
      // Add new task
      const task = {
        id: Date.now(),
        title,
        description,
        urgency: currentUrgency,
        createdAt: new Date().toISOString()
      };
      tasks.push(task);
    }

    saveTasks();
    renderTasks();
    taskForm.reset();
    setUrgency("medium");
  });

  function setUrgency(level) {
    urgencyBtns.forEach(b => {
      b.classList.remove('active');
      if (b.dataset.level === level) {
        b.classList.add('active');
        currentUrgency = level;
      }
    });
  }

  document.querySelectorAll('.filter-options .btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-options .btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderTasks();
    });
  });

  searchInput.addEventListener('input', () => {
    const query = searchInput.value.toLowerCase();
    if (!query) {
      searchDropdown.style.display = "none";
      return;
    }
    const allTasks = [...tasks, ...completedTasks];
    const matches = allTasks
      .filter(t => t.title.toLowerCase().includes(query))
      .sort((a, b) => urgencyOrder[a.urgency] - urgencyOrder[b.urgency])
      .slice(0, 5);
    if (matches.length === 0) {
      searchDropdown.style.display = "none";
      return;
    }
    searchDropdown.innerHTML = matches.map(m => `<div data-id="${m.id}">${m.title}</div>`).join("");
    searchDropdown.style.display = "block";
    searchDropdown.querySelectorAll('div').forEach(div => {
      div.addEventListener('click', () => {
        searchInput.value = div.textContent;
        searchDropdown.style.display = "none";
      });
    });
  });

  searchInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    handleSearchJump(searchInput.value.trim().toLowerCase());
  }
});


  function createTaskElement(task, isCompleted) {
    const taskElement = document.createElement('div');
    taskElement.className = "task-item";
    const urgencyColors = { urgent: "var(--urgent)", medium: "var(--medium)", "non-urgent": "var(--non-urgent)" };
    taskElement.innerHTML = `
      <div class="urgency-strip" style="background:${urgencyColors[task.urgency]}"></div>
      <div class="task-content">
        <div class="task-header">
          <h3 class="task-title">${task.title}</h3>
          <div class="task-actions">
            ${!isCompleted ? `<button class="action-btn btn-complete" data-id="${task.id}"><i class="fas fa-check"></i></button>` : ""}
            <button class="action-btn btn-edit" data-id="${task.id}"><i class="fas fa-pen"></i></button>
            <button class="action-btn btn-share" data-id="${task.id}"><i class="fas fa-share-alt"></i></button>
            <button class="action-btn btn-delete" data-id="${task.id}"><i class="fas fa-trash"></i></button>
          </div>
        </div>
        <p class="task-description">${task.description}</p>
        <div class="task-meta">
          Created: ${new Date(task.createdAt).toLocaleString()}
          ${isCompleted && task.completedAt ? `<br>Completed: ${new Date(task.completedAt).toLocaleString()}` : ""}
        </div>
      </div>`;

    if (!isCompleted) taskElement.querySelector('.btn-complete').addEventListener('click', () => handleComplete(task.id));
    taskElement.querySelector('.btn-share').addEventListener('click', () => handleShare(task));
    taskElement.querySelector('.btn-delete').addEventListener('click', () => handleDelete(task.id, isCompleted));
    taskElement.querySelector('.btn-edit').addEventListener('click', () => handleEdit(task));

    return taskElement;
  }

  function handleComplete(id) {
    const index = tasks.findIndex(t => t.id === id);
    if (index !== -1) {
      const [task] = tasks.splice(index, 1);
      task.completedAt = new Date().toISOString();
      completedTasks.push(task);
      saveTasks();
      renderTasks();
    }
  }

  function handleEdit(task) {
    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskDescription').value = task.description;
    editingTaskId = task.id;

    // Set urgency visually
    setUrgency(task.urgency);

    // Change button text
    document.querySelector("#taskForm button[type=submit]").textContent = "Update Task";
  }

  function handleDelete(id, isCompleted) {
    if (isCompleted) {
      completedTasks = completedTasks.filter(t => t.id !== id);
    } else {
      tasks = tasks.filter(t => t.id !== id);
    }
    saveTasks();
    renderTasks();
  }

  function handleShare(task) {
    const shareText = `Task: ${task.title}\nDescription: ${task.description}\nUrgency: ${task.urgency}`;
    if (navigator.share) {
      navigator.share({ title: "Task", text: shareText });
    } else {
      alert(shareText);
    }
  }

  function renderTasks() {
    taskList.innerHTML = "";
    let visibleTasks =
      currentFilter === "active" ? tasks :
      currentFilter === "completed" ? completedTasks :
      [...tasks, ...completedTasks];

    visibleTasks.sort((a, b) => urgencyOrder[a.urgency] - urgencyOrder[b.urgency]);

    if (visibleTasks.length === 0) {
      taskList.innerHTML = "<p>No tasks found.</p>";
      return;
    }

    visibleTasks.forEach(task => {
      const isCompleted = completedTasks.some(t => t.id === task.id);
      taskList.appendChild(createTaskElement(task, isCompleted));
    });
  }

  function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
    localStorage.setItem('completedTasks', JSON.stringify(completedTasks));
  }

  renderTasks();

  function handleSearchJump(query) {
  if (!query) return;

  const allTasks = [...tasks, ...completedTasks];
  const matched = allTasks.find(t => t.title.toLowerCase().includes(query));

  if (!matched) {
    alert("No matching task found.");
    return;
  }

  // Determine filter
  const isCompleted = completedTasks.some(t => t.id === matched.id);
  currentFilter = isCompleted ? "completed" : "active";

  // Update filter buttons visually
  document.querySelectorAll('.filter-options .btn').forEach(b => {
    b.classList.remove('active');
    if (b.dataset.filter === currentFilter) {
      b.classList.add('active');
    }
  });

  renderTasks();

  // Delay to allow rendering
  setTimeout(() => {
    const taskEl = [...document.querySelectorAll('.task-item')]
      .find(el => el.querySelector('.btn-edit')?.dataset.id == matched.id);

    if (taskEl) {
      taskEl.classList.add('highlighted-task');
      taskEl.scrollIntoView({ behavior: 'smooth', block: 'center' });

      setTimeout(() => {
        taskEl.classList.remove('highlighted-task');
      }, 3000); // highlight for 3 seconds
    }
  }, 100);
}
