// Application State
const state = {
    currentTab: 'timer',
    theme: localStorage.getItem('focus_theme') || 'light',
    timer: {
        mode: 'pomodoro', // pomodoro, shortBreak, longBreak
        duration: 25 * 60, // in seconds
        timeLeft: 25 * 60,
        isRunning: false,
        timerId: null,
        selectedTaskId: null
    },
    tasks: JSON.parse(localStorage.getItem('focus_tasks')) || [],
    taskFilter: 'all',
    stats: JSON.parse(localStorage.getItem('focus_stats')) || {
        totalPomodoros: 0,
        totalMinutes: 0,
        completedTasks: 0,
        history: []
    }
};

// Mode Durations (in seconds)
const DURATIONS = {
    pomodoro: 25 * 60,
    shortBreak: 5 * 60,
    longBreak: 15 * 60
};

// DOM Elements
const navItems = document.querySelectorAll('.nav-item');
const tabPanes = document.querySelectorAll('.tab-pane');
const pageTitle = document.getElementById('page-title');
const pageSubtitle = document.getElementById('page-subtitle');
const themeToggleBtn = document.getElementById('theme-toggle');

// Timer DOM Elements
const modeBtns = document.querySelectorAll('.mode-btn');
const minutesDisplay = document.getElementById('minutes');
const secondsDisplay = document.getElementById('seconds');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');
const progressRingCircle = document.querySelector('.progress-ring-circle');
const timerTaskSelect = document.getElementById('timer-task-select');
const activeTaskBadge = document.getElementById('active-task-badge');
const alarmSound = document.getElementById('alarm-sound');

// Task DOM Elements
const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title-input');
const taskPriorityInput = document.getElementById('task-priority-input');
const taskPomodorosInput = document.getElementById('task-pomodoros-input');
const taskList = document.getElementById('task-list');
const filterBtns = document.querySelectorAll('.filter-btn');

// Stats DOM Elements
const statTotalPomodoros = document.getElementById('stat-total-pomodoros');
const statTotalMinutes = document.getElementById('stat-total-minutes');
const statCompletedTasks = document.getElementById('stat-completed-tasks');
const historyList = document.getElementById('history-list');

// Initialize App
function init() {
    applyTheme(state.theme);
    setupNavigation();
    setupTimer();
    setupTasks();
    setupAmbientAudio();
    setupStats();
    updateTaskSelectDropdown();
    renderTasks();
    renderStats();
    updateTimerDisplay();
}

// --- Theme Management ---
function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    state.theme = theme;
    localStorage.setItem('focus_theme', theme);
    if (theme === 'dark') {
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i> <span>Light Mode</span>';
    } else {
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i> <span>Dark Mode</span>';
    }
}

themeToggleBtn.addEventListener('click', () => {
    applyTheme(state.theme === 'light' ? 'dark' : 'light');
});

// --- Navigation ---
function setupNavigation() {
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetTab = item.getAttribute('data-tab');
            switchTab(targetTab);
        });
    });
}

function switchTab(tabId) {
    state.currentTab = tabId;
    navItems.forEach(item => {
        if (item.getAttribute('data-tab') === tabId) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    tabPanes.forEach(pane => {
        if (pane.id === `${tabId}-tab`) {
            pane.classList.add('active');
        } else {
            pane.classList.remove('active');
        }
    });

    // Update Header Titles
    const titles = {
        timer: { title: 'Pomodoro Focus', subtitle: 'Boost your deep work sessions' },
        tasks: { title: 'Task Manager', subtitle: 'Organize and track your daily goals' },
        ambient: { title: 'Ambient Soundscapes', subtitle: 'Immerse in relaxing focus audio' },
        stats: { title: 'Productivity Analytics', subtitle: 'Review your focus performance' }
    };
    pageTitle.textContent = titles[tabId].title;
    pageSubtitle.textContent = titles[tabId].subtitle;
}

// --- Timer Logic ---
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * 125; // r = 125

function setupTimer() {
    progressRingCircle.style.strokeDasharray = CIRCLE_CIRCUMFERENCE;

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            if (state.timer.isRunning) {
                if (!confirm('Timer is running. Switch mode and reset timer?')) return;
                stopTimer();
            }
            const mode = btn.getAttribute('data-mode');
            setTimerMode(mode);
        });
    });

    startBtn.addEventListener('click', toggleTimer);
    resetBtn.addEventListener('click', resetTimer);

    timerTaskSelect.addEventListener('change', (e) => {
        state.timer.selectedTaskId = e.target.value ? parseInt(e.target.value) : null;
        updateActiveTaskBadge();
    });
}

function setTimerMode(mode) {
    state.timer.mode = mode;
    state.timer.duration = DURATIONS[mode];
    state.timer.timeLeft = DURATIONS[mode];

    modeBtns.forEach(b => {
        if (b.getAttribute('data-mode') === mode) {
            b.classList.add('active');
        } else {
            b.classList.remove('active');
        }
    });

    updateTimerDisplay();
}

function toggleTimer() {
    if (state.timer.isRunning) {
        pauseTimer();
    } else {
        startTimer();
    }
}

function startTimer() {
    state.timer.isRunning = true;
    startBtn.innerHTML = '<i class="fa-solid fa-pause"></i> Pause';
    startBtn.classList.add('paused');

    const startTime = Date.now();
    const initialTimeLeft = state.timer.timeLeft;

    state.timer.timerId = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        state.timer.timeLeft = Math.max(0, initialTimeLeft - elapsed);

        updateTimerDisplay();

        if (state.timer.timeLeft === 0) {
            clearInterval(state.timer.timerId);
            onTimerComplete();
        }
    }, 1000);
}

function pauseTimer() {
    state.timer.isRunning = false;
    clearInterval(state.timer.timerId);
    startBtn.innerHTML = '<i class="fa-solid fa-play"></i> Start';
    startBtn.classList.remove('paused');
}

function resetTimer() {
    pauseTimer();
    state.timer.timeLeft = DURATIONS[state.timer.mode];
    updateTimerDisplay();
}

function updateTimerDisplay() {
    const mins = Math.floor(state.timer.timeLeft / 60);
    const secs = state.timer.timeLeft % 60;

    minutesDisplay.textContent = String(mins).padStart(2, '0');
    secondsDisplay.textContent = String(secs).padStart(2, '0');

    // Update document title with countdown
    document.title = `(${minutesDisplay.textContent}:${secondsDisplay.textContent}) FocusHub`;

    // Update progress ring
    const progress = state.timer.timeLeft / state.timer.duration;
    const offset = CIRCLE_CIRCUMFERENCE * (1 - progress);
    progressRingCircle.style.strokeDashoffset = offset;
}

function onTimerComplete() {
    state.timer.isRunning = false;
    startBtn.innerHTML = '<i class="fa-solid fa-play"></i> Start';
    alarmSound.play().catch(e => console.log('Audio autoplay prevented:', e));

    if (state.timer.mode === 'pomodoro') {
        // Record Stats
        state.stats.totalPomodoros += 1;
        state.stats.totalMinutes += 25;

        // Add to history
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const dateStr = now.toLocaleDateString();
        
        let taskName = 'General Focus Session';
        if (state.timer.selectedTaskId) {
            const task = state.tasks.find(t => t.id === state.timer.selectedTaskId);
            if (task) {
                taskName = task.title;
                task.completedPomodoros = (task.completedPomodoros || 0) + 1;
            }
        }

        state.stats.history.unshift({
            title: taskName,
            time: `${dateStr} at ${timeStr}`,
            duration: '25 mins'
        });

        saveStats();
        saveTasks();
        renderStats();
        renderTasks();

        alert('Pomodoro session completed! Time for a break.');
        setTimerMode('shortBreak');
    } else {
        alert('Break ended! Ready to focus again?');
        setTimerMode('pomodoro');
    }
}

function updateActiveTaskBadge() {
    if (!state.timer.selectedTaskId) {
        activeTaskBadge.textContent = 'No active task';
        return;
    }
    const task = state.tasks.find(t => t.id === state.timer.selectedTaskId);
    if (task) {
        activeTaskBadge.textContent = `Active: ${task.title}`;
    } else {
        activeTaskBadge.textContent = 'No active task';
    }
}

// --- Task Management ---
function setupTasks() {
    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = taskTitleInput.value.trim();
        if (!title) return;

        const newTask = {
            id: Date.now(),
            title,
            priority: taskPriorityInput.value,
            estimatedPomodoros: parseInt(taskPomodorosInput.value) || 1,
            completedPomodoros: 0,
            completed: false
        };

        state.tasks.push(newTask);
        saveTasks();
        renderTasks();
        updateTaskSelectDropdown();

        taskTitleInput.value = '';
        taskPomodorosInput.value = '1';
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.taskFilter = btn.getAttribute('data-filter');
            renderTasks();
        });
    });
}

function saveTasks() {
    localStorage.setItem('focus_tasks', JSON.stringify(state.tasks));
}

function renderTasks() {
    taskList.innerHTML = '';

    let filteredTasks = state.tasks;
    if (state.taskFilter === 'active') {
        filteredTasks = state.tasks.filter(t => !t.completed);
    } else if (state.taskFilter === 'completed') {
        filteredTasks = state.tasks.filter(t => t.completed);
    }

    if (filteredTasks.length === 0) {
        taskList.innerHTML = '<li class="empty-history">No tasks found. Add a task above to get started!</li>';
        return;
    }

    filteredTasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.innerHTML = `
            <div class="task-info-left">
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} data-id="${task.id}">
                <div class="task-details">
                    <span class="task-title">${escapeHtml(task.title)}</span>
                    <div class="task-meta">
                        <span class="priority-badge priority-${task.priority}">${task.priority}</span>
                        <span><i class="fa-solid fa-fire"></i> ${task.completedPomodoros || 0}/${task.estimatedPomodoros} pomodoros</span>
                    </div>
                </div>
            </div>
            <div class="task-actions">
                <button class="task-action-btn delete" data-id="${task.id}" title="Delete Task"><i class="fa-solid fa-trash"></i></button>
            </div>
        `;

        // Event listeners for task item
        const checkbox = li.querySelector('.task-checkbox');
        checkbox.addEventListener('change', () => {
            task.completed = checkbox.checked;
            if (task.completed) {
                state.stats.completedTasks += 1;
                saveStats();
                renderStats();
            } else {
                state.stats.completedTasks = Math.max(0, state.stats.completedTasks - 1);
                saveStats();
                renderStats();
            }
            saveTasks();
            renderTasks();
        });

        const deleteBtn = li.querySelector('.task-action-btn.delete');
        deleteBtn.addEventListener('click', () => {
            state.tasks = state.tasks.filter(t => t.id !== task.id);
            if (state.timer.selectedTaskId === task.id) {
                state.timer.selectedTaskId = null;
                updateActiveTaskBadge();
            }
            saveTasks();
            renderTasks();
            updateTaskSelectDropdown();
        });

        taskList.appendChild(li);
    });
}

function updateTaskSelectDropdown() {
    timerTaskSelect.innerHTML = '<option value="">Select a task...</option>';
    state.tasks.filter(t => !t.completed).forEach(task => {
        const opt = document.createElement('option');
        opt.value = task.id;
        opt.textContent = task.title;
        if (state.timer.selectedTaskId === task.id) {
            opt.selected = true;
        }
        timerTaskSelect.appendChild(opt);
    });
    updateActiveTaskBadge();
}

// --- Web Audio API Ambient Soundscapes ---
let audioCtx = null;
const activeSounds = {};

function setupAmbientAudio() {
    const soundCards = document.querySelectorAll('.sound-card');

    soundCards.forEach(card => {
        const soundType = card.getAttribute('data-sound');
        const slider = card.querySelector('.volume-slider');
        const toggleBtn = card.querySelector('.sound-toggle-btn');

        toggleBtn.addEventListener('click', () => {
            if (slider.value == 0) {
                slider.value = 50;
            } else {
                slider.value = 0;
            }
            updateSoundVolume(soundType, slider.value, card);
        });

        slider.addEventListener('input', () => {
            updateSoundVolume(soundType, slider.value, card);
        });
    });
}

function getAudioContext() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
    return audioCtx;
}

function updateSoundVolume(type, val, cardElement) {
    const volume = val / 100;
    if (volume > 0) {
        cardElement.classList.add('active');
    } else {
        cardElement.classList.remove('active');
    }

    if (!activeSounds[type]) {
        if (volume > 0) {
            activeSounds[type] = createAmbientGenerator(type, volume);
        }
    } else {
        activeSounds[type].setVolume(volume);
        if (volume === 0) {
            activeSounds[type].stop();
            delete activeSounds[type];
        }
    }
}

function createAmbientGenerator(type, initialVolume) {
    const ctx = getAudioContext();
    const gainNode = ctx.createGain();
    gainNode.gain.setValueAtTime(initialVolume * 0.15, ctx.currentTime);
    gainNode.connect(ctx.destination);

    let sourceNode = null;
    let filterNode = null;

    if (type === 'whitenoise' || type === 'rain' || type === 'forest' || type === 'waves') {
        // Create pink/white noise buffer
        const bufferSize = 2 * ctx.sampleRate;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            if (type === 'rain' || type === 'forest' || type === 'waves') {
                // Pink noise filter approximation
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
                output[i] *= 0.11;
                b6 = white * 0.115926;
            } else {
                output[i] = white * 0.2;
            }
        }

        sourceNode = ctx.createBufferSource();
        sourceNode.buffer = noiseBuffer;
        sourceNode.loop = true;

        filterNode = ctx.createBiquadFilter();
        if (type === 'rain') {
            filterNode.type = 'lowpass';
            filterNode.frequency.value = 1000;
        } else if (type === 'forest') {
            filterNode.type = 'bandpass';
            filterNode.frequency.value = 800;
            filterNode.Q.value = 1.5;
        } else if (type === 'waves') {
            filterNode.type = 'lowpass';
            filterNode.frequency.value = 400;
        } else {
            filterNode.type = 'lowpass';
            filterNode.frequency.value = 3000;
        }

        sourceNode.connect(filterNode);
        filterNode.connect(gainNode);
        sourceNode.start(0);
    }

    return {
        setVolume: (vol) => {
            if (gainNode) {
                gainNode.gain.setValueAtTime(vol * 0.15, ctx.currentTime);
            }
        },
        stop: () => {
            if (sourceNode) {
                try { sourceNode.stop(); } catch(e){}
                sourceNode.disconnect();
            }
            if (filterNode) filterNode.disconnect();
            if (gainNode) gainNode.disconnect();
        }
    };
}

// --- Stats / Analytics ---
function setupStats() {
    renderStats();
}

function saveStats() {
    localStorage.setItem('focus_stats', JSON.stringify(state.stats));
}

function renderStats() {
    statTotalPomodoros.textContent = state.stats.totalPomodoros;
    statTotalMinutes.textContent = state.stats.totalMinutes;
    statCompletedTasks.textContent = state.stats.completedTasks;

    if (!state.stats.history || state.stats.history.length === 0) {
        historyList.innerHTML = '<li class="empty-history">No focus sessions recorded yet. Start the timer to track progress!</li>';
        return;
    }

    historyList.innerHTML = '';
    state.stats.history.slice(0, 10).forEach(item => {
        const li = document.createElement('li');
        li.className = 'history-item';
        li.innerHTML = `
            <div>
                <strong>${escapeHtml(item.title)}</strong>
                <div style="font-size: 0.8rem; color: var(--text-secondary);">${item.time}</div>
            </div>
            <span class="badge">${item.duration}</span>
        `;
        historyList.appendChild(li);
    });
}

// Utility: Escape HTML to prevent XSS
function escapeHtml(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}

// Run init on DOM load
document.addEventListener('DOMContentLoaded', init);
