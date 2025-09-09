let deadlinePicker;

const user = JSON.parse(localStorage.getItem('user'));
if (!user || !user.token) {
    window.location.href = '/frontend/login.html';
}

document.addEventListener('DOMContentLoaded', () => {
    deadlinePicker = flatpickr("#task-deadline", {
        enableTime: true,
        dateFormat: "Y-m-d H:i",
        altInput: true,
        altFormat: "F j, Y at h:i K",
    });

    // --- NEW NAVBAR AND LOGOUT LOGIC ---
    const userMenuTrigger = document.getElementById('user-menu-trigger');
    const userEmailDisplay = document.getElementById('user-email-display');
    const logoutBtn = document.getElementById('logout-btn');

    // Set the user's email in the navbar
    if (user && user.email) {
        userEmailDisplay.textContent = user.email;
    }

    // Toggle the dropdown menu
    userMenuTrigger.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevent click from bubbling up to the window
        userMenuTrigger.classList.toggle('active');
    });

    // Close dropdown if clicking outside
    window.addEventListener('click', () => {
        if (userMenuTrigger.classList.contains('active')) {
            userMenuTrigger.classList.remove('active');
        }
    });

    // Handle logout
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('user');
        window.location.href = '/frontend/login.html';
    });

    // --- SETUP EVENT LISTENERS (No more logout button creation here) ---
    document.getElementById('open-modal-bar').addEventListener('click', () => openTaskForm());
    document.getElementById('close-modal-btn').addEventListener('click', closeTaskForm);
    document.getElementById('save-task-btn').addEventListener('click', saveTask);
    tasksContainer.addEventListener('click', handleTaskAction);
    document.getElementById('add-subtask-btn-modal').addEventListener('click', () => addSubtaskInput());
    document.getElementById('subtasks-container-modal').addEventListener('click', (e) => {
        if (e.target.closest('.remove-subtask-btn')) {
            e.target.closest('.subtask-input-group').remove();
        }
    });
    document.getElementById('search-input').addEventListener('input', () => renderTasks());
    document.querySelector('.filter-buttons').addEventListener('click', handleFilterClick);
    document.getElementById('sort-deadline-btn').addEventListener('click', toggleSortByDeadline);

    // Initial load
    loadTasks();
    requestNotificationPermission();
    setInterval(updateAllTimers, 1000);
    setInterval(checkDeadlinesForNotifications, 60 * 1000);
});

// --- CLEANED UP SCRIPT (Global vars and functions) ---
const tasksContainer = document.getElementById('tasks-container');
const modal = document.getElementById('task-modal');
const API_URL = 'http://localhost:5001/api/tasks';
let state = { filter: 'all', sortByDeadline: false };

function clearForm() {
    document.getElementById('task-id').value = '';
    document.getElementById('task-title').value = '';
    if (deadlinePicker) deadlinePicker.clear();
    document.getElementById('task-priority').value = 'low';
    document.getElementById('subtasks-container-modal').innerHTML = '';
}

function addSubtaskInput(text = '') {
    const container = document.getElementById('subtasks-container-modal');
    const div = document.createElement('div');
    div.className = 'subtask-input-group';
    div.innerHTML = `<input type="text" class="subtask-input" placeholder="New subtask..." value="${text}"><button type="button" class="remove-subtask-btn"><i class="fas fa-times-circle"></i></button>`;
    container.appendChild(div);
}

async function openTaskForm(task = null) {
    clearForm();
    const modalTitle = document.getElementById('modal-title');
    const saveButton = document.getElementById('save-task-btn');
    if (task) {
        modalTitle.textContent = 'Edit Task';
        saveButton.textContent = 'Update Task';
        document.getElementById('task-id').value = task.id;
        document.getElementById('task-title').value = task.title;
        deadlinePicker.setDate(task.deadline || '');
        document.getElementById('task-priority').value = task.priority;
        if (task.subtasks) task.subtasks.forEach(st => addSubtaskInput(st.text));
    } else {
        modalTitle.textContent = 'Add New Task';
        saveButton.textContent = 'Save Task';
    }
    modal.style.display = 'block';
}

async function saveTask() {
    const taskId = document.getElementById('task-id').value;
    const title = document.getElementById('task-title').value.trim();
    if (!title) { alert('Please enter a task title.'); return; }

    const subtaskInputs = document.querySelectorAll('.subtask-input-group .subtask-input');
    const subtasks = Array.from(subtaskInputs).map(input => {
        if (input.value.trim() === '') return null;
        return { text: input.value.trim(), completed: false };
    }).filter(Boolean);

    const taskData = { title, deadline: document.getElementById('task-deadline').value, priority: document.getElementById('task-priority').value, subtasks: subtasks };
    const requestOptions = {
        method: taskId ? 'PUT' : 'POST',
        body: JSON.stringify(taskData),
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.token}` }
    };
    const url = taskId ? `${API_URL}/${taskId}` : API_URL;

    const response = await fetch(url, requestOptions);
    if (!response.ok) console.error('Failed to save task');
    renderTasks();
    closeTaskForm();
}

async function handleTaskAction(e) {
    const taskElement = e.target.closest('.task');
    if (!taskElement) return;
    const taskId = taskElement.dataset.id;
    if (e.target.matches('.subtask-checkbox')) {
        toggleSubtaskComplete(taskId, e.target.dataset.subtaskId, e.target.checked);
    } else if (e.target.closest('.edit-btn')) {
        const tasks = await getTasks();
        openTaskForm(tasks.find(t => t.id === taskId));
    } else if (e.target.closest('.complete-btn')) {
        toggleTaskComplete(taskId);
    } else if (e.target.closest('.delete-btn')) {
        deleteTask(taskId);
    }
}

async function toggleSubtaskComplete(taskId, subtaskId, isChecked) {
    const tasks = await getTasks();
    const task = tasks.find(t => t.id === taskId);
    if (task && task.subtasks) {
        const subtask = task.subtasks.find(st => st._id === subtaskId);
        if (subtask) subtask.completed = isChecked;
        await fetch(`${API_URL}/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify({ subtasks: task.subtasks }),
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.token}` }
        });
    }
    renderTasks();
}

async function renderTasks() {
    let tasks = await getTasks();
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    if (searchTerm) tasks = tasks.filter(t => t.title.toLowerCase().includes(searchTerm));
    if (state.filter === 'active') tasks = tasks.filter(t => !t.completed);
    else if (state.filter === 'completed') tasks = tasks.filter(t => t.completed);
    if (state.sortByDeadline) tasks.sort((a, b) => (!a.deadline) ? 1 : (!b.deadline) ? -1 : new Date(a.deadline) - new Date(b.deadline));
    tasksContainer.innerHTML = '';
    if (tasks.length === 0) {
        tasksContainer.innerHTML = '<p style="text-align:center; color: #888; padding: 20px;">No tasks found. Time to add one!</p>';
    } else {
        tasks.forEach(task => tasksContainer.appendChild(createTaskElement(task)));
    }
    updateAllTimers();
    updateProgressTracker();
}

function createTaskElement(task) {
    const taskElement = document.createElement('div');
    taskElement.className = `task ${task.priority} ${task.completed ? 'completed' : ''}`;
    taskElement.dataset.id = task.id;
    const deadlineInfo = task.deadline ? `
      <div class="task-timer" data-deadline="${task.deadline}">
        <i class="fas fa-clock"></i>
        <span></span>
      </div>
    ` : '';
    let subtasksHTML = '';
    if (task.subtasks && task.subtasks.length > 0) {
        const completedCount = task.subtasks.filter(st => st.completed).length;
        const progress = (completedCount / task.subtasks.length) * 100;
        subtasksHTML = `<div class="task-progress-container"><div class="task-progress-bar" style="width: ${progress}%"></div></div><ul class="subtask-list">`;
        task.subtasks.forEach(st => {
            subtasksHTML += `<li class="subtask-item ${st.completed ? 'completed' : ''}"><input type="checkbox" class="subtask-checkbox" id="${st._id}" data-subtask-id="${st._id}" ${st.completed ? 'checked' : ''}><label for="${st._id}">${st.text}</label></li>`;
        });
        subtasksHTML += `</ul>`;
    }
    taskElement.innerHTML = `
      <div class="task-content">
        <div class="task-title">${task.title} 
        
  </div>
        ${deadlineInfo}
        ${subtasksHTML}
      </div>
      <div class="task-actions">
        <button class="edit-btn" title="Edit"><i class="fas fa-edit"></i></button>
        <button class="complete-btn" title="Complete"><i class="fas fa-check-circle"></i></button>
        <button class="delete-btn" title="Delete"><i class="fas fa-trash"></i></button>
      </div>`;
    return taskElement;
}

async function getTasks() {
    const response = await fetch(API_URL, {
        headers: { 'Authorization': `Bearer ${user.token}` }
    });
    const data = await response.json();
    if (!response.ok) { console.error(data.error); return []; }
    return data.map(task => ({ ...task, id: task._id }));
}

async function deleteTask(taskId) {
    await fetch(`${API_URL}/${taskId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${user.token}` }
    });
    renderTasks();
}

async function toggleTaskComplete(taskId) {
    const tasks = await getTasks();
    const task = tasks.find(t => t.id === taskId);
    if (task) {
        await fetch(`${API_URL}/${taskId}`, {
            method: 'PUT',
            body: JSON.stringify({ completed: !task.completed }),
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.token}` }
        });
    }
    renderTasks();
}

function handleFilterClick(e) {
    if (e.target.matches('.filter-btn')) {
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');
        state.filter = e.target.dataset.filter;
        renderTasks();
    }
}

function toggleSortByDeadline() {
    state.sortByDeadline = !state.sortByDeadline;
    document.getElementById('sort-deadline-btn').classList.toggle('active', state.sortByDeadline);
    renderTasks();
}

async function updateProgressTracker() {
    const tasks = await getTasks();
    const completedTasks = tasks.filter(t => t.completed).length;
    const totalTasks = tasks.length;
    const progress = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
    document.getElementById('progress-bar').style.width = `${progress}%`;
    document.getElementById('progress-text').textContent = totalTasks > 0 ? `${completedTasks} of ${totalTasks} tasks completed` : 'No tasks yet.';
}

function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission();
    }
}

async function checkDeadlinesForNotifications() {
    if (Notification.permission !== 'granted') return;
    const tasks = await getTasks();
    tasks.forEach(async (task) => {
        if (task.deadline && !task.completed && !task.notificationSent) {
            const deadlineTime = new Date(task.deadline).getTime();
            if (deadlineTime > Date.now() && deadlineTime - Date.now() < 5 * 60 * 1000) {
                new Notification('Task Reminder', { body: `Your task "${task.title}" is due soon!` });
                await fetch(`${API_URL}/${task.id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ notificationSent: true }),
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${user.token}` }
                });
            }
        }
    });
}

function closeTaskForm() {
    modal.style.display = 'none';
    clearForm();
}

async function loadTasks() { await renderTasks(); }

function updateAllTimers() {
    document.querySelectorAll('.task-timer').forEach(timerEl => {
        const deadline = timerEl.dataset.deadline;
        if (!deadline) return;

        // Find the single span for the text
        const timerTextSpan = timerEl.querySelector('span');
        if (!timerTextSpan) return;

        const distance = new Date(deadline).getTime() - Date.now();
        const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        const days = Math.floor(distance / (1000 * 60 * 60 * 24));

        // Reset the color classes each time
        timerEl.className = 'task-timer';

        // Set the human-readable text and color class
        if (distance < 0) {
            timerTextSpan.textContent = 'Expired';
            timerEl.classList.add('timer-expired');
        } else if (distance < 60 * 60 * 1000) { // Less than 1 hour
            timerTextSpan.textContent = `Due in ${minutes}m`;
            timerEl.classList.add('timer-urgent');
        } else if (distance < 24 * 60 * 60 * 1000) { // Less than 24 hours
            timerTextSpan.textContent = `Due in ${hours}h ${minutes}m`;
            timerEl.classList.add('timer-urgent');
        } else if (distance < 48 * 60 * 60 * 1000) { // Less than 48 hours
            timerTextSpan.textContent = 'Due tomorrow';
            timerEl.classList.add('timer-soon');
        } else if (distance < 7 * 24 * 60 * 60 * 1000) { // Less than 7 days
            timerTextSpan.textContent = `Due in ${days} days`;
            timerEl.classList.add('timer-soon');
        } else {
            // For deadlines far in the future, show the date
            const deadlineDate = new Date(deadline);
            timerTextSpan.textContent = `Due on ${deadlineDate.toLocaleDateString()}`;
            timerEl.classList.add('timer-normal');
        }
    });
}
