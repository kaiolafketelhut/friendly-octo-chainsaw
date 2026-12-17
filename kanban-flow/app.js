// Kanban Flow App logic
document.addEventListener('DOMContentLoaded', () => {
    // State initialization
    let tasks = JSON.parse(localStorage.getItem('kanban_tasks')) || [
        { id: '1', title: 'Design Portfolio Landing Page', desc: 'Create a stunning glassmorphism landing page for GitHub Pages.', priority: 'high', status: 'done' },
        { id: '2', title: 'Build Focus Hub App', desc: 'Pomodoro timer, task manager, and ambient soundscapes.', priority: 'high', status: 'done' },
        { id: '3', title: 'Develop Neon Breakout Game', desc: 'HTML5 arcade game with power-ups and neon glow effects.', priority: 'medium', status: 'done' },
        { id: '4', title: 'Add Kanban Flow Board', desc: 'Visual task management with local storage persistence.', priority: 'medium', status: 'inprogress' },
        { id: '5', title: 'Deploy to GitHub Pages', desc: 'Test all apps and push final repository updates.', priority: 'low', status: 'todo' }
    ];

    // DOM Elements
    const todoList = document.getElementById('todo-list');
    const inprogressList = document.getElementById('inprogress-list');
    const doneList = document.getElementById('done-list');

    const todoCount = document.getElementById('todo-count');
    const inprogressCount = document.getElementById('inprogress-count');
    const doneCount = document.getElementById('done-count');

    const taskModal = document.getElementById('task-modal');
    const openModalBtn = document.getElementById('open-modal-btn');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const cancelModalBtn = document.getElementById('cancel-modal-btn');
    const taskForm = document.getElementById('task-form');

    const modalTitleText = document.getElementById('modal-title-text');
    const taskIdInput = document.getElementById('task-id');
    const taskTitleInput = document.getElementById('task-title');
    const taskDescInput = document.getElementById('task-desc');
    const taskPriorityInput = document.getElementById('task-priority');
    const taskColumnInput = document.getElementById('task-column');

    // Save tasks to LocalStorage
    function saveTasks() {
        localStorage.setItem('kanban_tasks', JSON.stringify(tasks));
        renderBoard();
    }

    // Render Board
    function renderBoard() {
        todoList.innerHTML = '';
        inprogressList.innerHTML = '';
        doneList.innerHTML = '';

        let todoArr = tasks.filter(t => t.status === 'todo');
        let inprogressArr = tasks.filter(t => t.status === 'inprogress');
        let doneArr = tasks.filter(t => t.status === 'done');

        todoCount.textContent = todoArr.length;
        inprogressCount.textContent = inprogressArr.length;
        doneCount.textContent = doneArr.length;

        todoArr.forEach(task => todoList.appendChild(createTaskCard(task)));
        inprogressArr.forEach(task => inprogressList.appendChild(createTaskCard(task)));
        doneArr.forEach(task => doneList.appendChild(createTaskCard(task)));
    }

    // Create Task Card DOM element
    function createTaskCard(task) {
        const card = document.createElement('div');
        card.className = 'task-card';
        card.draggable = true;
        card.dataset.id = task.id;

        card.innerHTML = `
            <div class="card-top">
                <span class="card-title">${escapeHTML(task.title)}</span>
                <span class="priority-badge priority-${task.priority}">${task.priority}</span>
            </div>
            ${task.desc ? `<p class="card-desc">${escapeHTML(task.desc)}</p>` : ''}
            <div class="card-footer-actions">
                <div class="move-buttons">
                    ${task.status !== 'todo' ? `<button class="action-btn move-left" title="Move Left" data-id="${task.id}"><i class="fa-solid fa-chevron-left"></i></button>` : ''}
                    ${task.status !== 'done' ? `<button class="action-btn move-right" title="Move Right" data-id="${task.id}"><i class="fa-solid fa-chevron-right"></i></button>` : ''}
                </div>
                <div class="move-buttons">
                    <button class="action-btn edit-btn" title="Edit Task" data-id="${task.id}"><i class="fa-solid fa-pen"></i></button>
                    <button class="action-btn delete-btn" title="Delete Task" data-id="${task.id}"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        `;

        // Event Listeners for card buttons
        const moveLeftBtn = card.querySelector('.move-left');
        const moveRightBtn = card.querySelector('.move-right');
        const editBtn = card.querySelector('.edit-btn');
        const deleteBtn = card.querySelector('.delete-btn');

        if (moveLeftBtn) {
            moveLeftBtn.addEventListener('click', () => moveTask(task.id, 'left'));
        }
        if (moveRightBtn) {
            moveRightBtn.addEventListener('click', () => moveTask(task.id, 'right'));
        }
        editBtn.addEventListener('click', () => openEditModal(task));
        deleteBtn.addEventListener('click', () => deleteTask(task.id));

        return card;
    }

    // Move task across columns
    function moveTask(id, direction) {
        const task = tasks.find(t => t.id === id);
        if (!task) return;

        const columns = ['todo', 'inprogress', 'done'];
        const currentIndex = columns.indexOf(task.status);

        if (direction === 'right' && currentIndex < columns.length - 1) {
            task.status = columns[currentIndex + 1];
        } else if (direction === 'left' && currentIndex > 0) {
            task.status = columns[currentIndex - 1];
        }

        saveTasks();
    }

    // Delete task
    function deleteTask(id) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
    }

    // Open Modal for Creation
    openModalBtn.addEventListener('click', () => {
        modalTitleText.textContent = 'Create New Task';
        taskIdInput.value = '';
        taskTitleInput.value = '';
        taskDescInput.value = '';
        taskPriorityInput.value = 'medium';
        taskColumnInput.value = 'todo';
        taskModal.classList.add('active');
    });

    // Inline add button
    document.querySelectorAll('.add-card-inline').forEach(btn => {
        btn.addEventListener('click', () => {
            const status = btn.dataset.status;
            modalTitleText.textContent = 'Create New Task';
            taskIdInput.value = '';
            taskTitleInput.value = '';
            taskDescInput.value = '';
            taskPriorityInput.value = 'medium';
            taskColumnInput.value = status;
            taskModal.classList.add('active');
        });
    });

    // Open Modal for Editing
    function openEditModal(task) {
        modalTitleText.textContent = 'Edit Task';
        taskIdInput.value = task.id;
        taskTitleInput.value = task.title;
        taskDescInput.value = task.desc || '';
        taskPriorityInput.value = task.priority;
        taskColumnInput.value = task.status;
        taskModal.classList.add('active');
    }

    // Close Modal
    function closeModal() {
        taskModal.classList.remove('active');
    }

    closeModalBtn.addEventListener('click', closeModal);
    cancelModalBtn.addEventListener('click', closeModal);
    taskModal.addEventListener('click', (e) => {
        if (e.target === taskModal) closeModal();
    });

    // Form Submit
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const id = taskIdInput.value;
        const title = taskTitleInput.value.trim();
        const desc = taskDescInput.value.trim();
        const priority = taskPriorityInput.value;
        const status = taskColumnInput.value;

        if (!title) return;

        if (id) {
            // Edit existing
            const task = tasks.find(t => t.id === id);
            if (task) {
                task.title = title;
                task.desc = desc;
                task.priority = priority;
                task.status = status;
            }
        } else {
            // Create new
            const newTask = {
                id: Date.now().toString(),
                title,
                desc,
                priority,
                status
            };
            tasks.push(newTask);
        }

        saveTasks();
        closeModal();
    });

    // Helper for XSS safety
    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
        );
    }

    // Initial render
    renderBoard();
});
