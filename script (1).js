document.addEventListener('DOMContentLoaded', () => {
    // Basic State
    let tasks = JSON.parse(localStorage.getItem('myTaskManager_tasks')) || [];
    let currentFilter = 'all';

    // DOM Elements
    const taskListEl = document.getElementById('task-list');
    const emptyStateEl = document.getElementById('empty-state');
    const fabAdd = document.getElementById('fab-add');
    const addModal = document.getElementById('add-task-modal');
    const modalCloseBtn = document.getElementById('modal-close');
    const addTaskForm = document.getElementById('add-task-form');
    const filterBtns = document.querySelectorAll('.filter-btn');

    // Init
    renderTasks();

    // Listeners
    fabAdd.addEventListener('click', openModal);
    modalCloseBtn.addEventListener('click', closeModal);
    addModal.addEventListener('click', (e) => {
        // Closes when clicking outside the modal content
        if (e.target === addModal) closeModal();
    });

    addTaskForm.addEventListener('submit', handleAddTask);

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update active styling
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Set filter category and re-render visually
            currentFilter = btn.dataset.filter;

            // Add subtle fade animation to the task list
            taskListEl.style.opacity = '0';
            setTimeout(() => {
                renderTasks();
                taskListEl.style.transition = 'opacity 0.2s ease';
                taskListEl.style.opacity = '1';
                setTimeout(() => {
                    taskListEl.style.transition = '';
                }, 200);
            }, 150);
        });
    });



    function saveTasks() {
        localStorage.setItem('myTaskManager_tasks', JSON.stringify(tasks));
    }

    function openModal() {
        addModal.classList.remove('hidden');
        // setTimeout ensures the modal is displayed before focusing
        setTimeout(() => document.getElementById('task-title').focus(), 100);
    }

    function closeModal() {
        addModal.classList.add('hidden');
        // Reset form after transition
        setTimeout(() => addTaskForm.reset(), 300);
    }

    function handleAddTask(e) {
        e.preventDefault();

        const titleInput = document.getElementById('task-title');
        const descInput = document.getElementById('task-desc');
        const dateInput = document.getElementById('task-date');

        const title = titleInput.value.trim();
        const desc = descInput.value.trim();
        const dueDate = dateInput.value;

        if (!title) return; // Basic validation check

        const newTask = {
            id: Date.now().toString(),
            title,
            description: desc,
            dueDate,
            status: 'pending',
            createdAt: new Date().toISOString()
        };

        tasks.unshift(newTask); // Place new task at the top
        saveTasks();

        closeModal();

        // Return to "All" view if not there already and render
        if (currentFilter !== 'all') {
            document.querySelector('.filter-btn[data-filter="all"]').click();
        } else {
            renderTasks();
        }
    }

    function toggleTaskStatus(id, event) {
        // Find task and update its state
        const index = tasks.findIndex(t => t.id === id);
        if (index > -1) {
            tasks[index].status = tasks[index].status === 'completed' ? 'pending' : 'completed';
            saveTasks();

            const card = document.querySelector(`[data-id="${id}"]`);
            if (card) {
                // Determine whether it needs animation
                if (tasks[index].status === 'completed') {
                    card.classList.add('completed');
                } else {
                    card.classList.remove('completed');
                }
            }

            // Remove from current view if it mismatches filter
            if (currentFilter !== 'all') {
                setTimeout(() => {
                    card.classList.add('slide-out');
                    setTimeout(() => renderTasks(), 400); // 400ms matches slideOut right animation
                }, 300); // Wait briefly to show interaction
            }
        }
    }

    function deleteTask(id) {
        const card = document.querySelector(`[data-id="${id}"]`);
        if (card) {
            // Animate out
            card.style.animation = 'slideOutRight 0.4s ease forwards';

            // When animation is finished, update data + DOM
            setTimeout(() => {
                tasks = tasks.filter(t => t.id !== id);
                saveTasks();
                renderTasks();
            }, 400); // Matches CSS animation duration
        }
    }

    function renderTasks() {
        let filteredTasks = tasks;

        if (currentFilter === 'pending') {
            filteredTasks = tasks.filter(t => t.status === 'pending');
        } else if (currentFilter === 'completed') {
            filteredTasks = tasks.filter(t => t.status === 'completed');
        }

        // Show empty state visually if no tasks
        if (filteredTasks.length === 0) {
            taskListEl.innerHTML = '';
            emptyStateEl.classList.remove('hidden');
            return;
        }

        emptyStateEl.classList.add('hidden');
        taskListEl.innerHTML = '';

        filteredTasks.forEach((task, index) => {
            const isCompleted = task.status === 'completed';

            const card = document.createElement('div');
            card.className = `task-card ${isCompleted ? 'completed' : ''}`;
            card.dataset.id = task.id;

            // Stagger animations based on index loosely
            card.style.animationDelay = `${index * 0.05}s`;

            const checkboxHtml = `
                <div class="checkbox-container">
                    <div class="custom-checkbox">
                        <i class="fa-solid fa-check"></i>
                    </div>
                </div>
            `;

            const descHtml = task.description
                ? `<p class="task-desc">${escapeHtml(task.description)}</p>`
                : '';

            const dateHtml = task.dueDate
                ? `<div class="task-date"><i class="fa-regular fa-calendar"></i> ${formatDate(task.dueDate)}</div>`
                : '';

            card.innerHTML = `
                ${checkboxHtml}
                <div class="task-content">
                    <h3 class="task-title">${escapeHtml(task.title)}</h3>
                    ${descHtml}
                    ${dateHtml}
                </div>
                <button class="delete-btn" aria-label="Delete task">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            `;

            // Bind listeners
            const checkboxContainer = card.querySelector('.checkbox-container');
            const deleteBtn = card.querySelector('.delete-btn');

            checkboxContainer.addEventListener('click', (e) => toggleTaskStatus(task.id, e));
            deleteBtn.addEventListener('click', (e) => deleteTask(task.id));

            taskListEl.appendChild(card);
        });
    }

    // Helper XSS Escaper
    function escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // Helper Format Date
    function formatDate(dateString) {
        if (!dateString) return '';
        const options = { month: 'short', day: 'numeric', year: 'numeric' };
        // Create date without timezone shift
        const [year, month, day] = dateString.split("-");
        const date = new Date(year, month - 1, day);
        return date.toLocaleDateString('en-US', options);
    }
});
