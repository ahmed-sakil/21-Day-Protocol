// === GLOBALS ===
let currentUser = null;
let currentData = null;
let tempHabits = [];

// === 0. AUTO-RUN: CHECK SESSION ===
// This runs immediately when script loads
window.onload = function() {
    checkSession();
};

function checkSession() {
    const savedUser = localStorage.getItem('active_session_user');
    if (savedUser) {
        performLogin(savedUser);
    }
}

// === 1. LOGIN LOGIC ===

// Called when clicking the "Start Dashboard" button
function handleLogin() {
    const input = document.getElementById('username-input');
    const username = input.value.trim();

    if (!username) {
        alert("Please enter a username.");
        return;
    }

    // Save session so it persists on refresh
    localStorage.setItem('active_session_user', username);
    performLogin(username);
}

// The internal function that switches the UI
function performLogin(username) {
    currentUser = username;
    
    // UI Switch
    document.getElementById('login-view').classList.add('hidden');
    document.getElementById('dashboard-view').classList.remove('hidden');
    
    // Navbar Update
    document.getElementById('user-display').innerText = currentUser;

    loadUserData();
}

function handleLogout() {
    // Clear the session key
    localStorage.removeItem('active_session_user');
    location.reload(); // Refresh page to return to login screen
}

// === 2. DATA LOAD/SAVE ===
function loadUserData() {
    const key = `tracker_v2_${currentUser}`; // v2 to ensure fresh data structure
    const data = localStorage.getItem(key);

    if (data) {
        currentData = JSON.parse(data);
    } else {
        currentData = {
            active: false,
            startDate: null,
            habits: [],
            progress: []
        };
    }
    updateDashboard();
}

function saveUserData() {
    const key = `tracker_v2_${currentUser}`;
    localStorage.setItem(key, JSON.stringify(currentData));
    updateProgress();
}

// === 3. DASHBOARD STATE ===
function updateDashboard() {
    const setup = document.getElementById('setup-section');
    const active = document.getElementById('active-challenge-section');

    if (currentData.active) {
        setup.classList.add('hidden');
        active.classList.remove('hidden');
        renderTable();
        updateProgress();
    } else {
        setup.classList.remove('hidden');
        active.classList.add('hidden');
        initSetup();
    }
}

// === 4. SETUP LOGIC ===
function initSetup() {
    tempHabits = [];
    document.getElementById('habit-preview-list').innerHTML = '';
    document.getElementById('habit-input').value = '';
    document.getElementById('end-date-display').innerText = "Select a start date...";

    // 1. Set Min Date to Today
    const today = new Date().toISOString().split('T')[0];
    const dateInput = document.getElementById('start-date');
    dateInput.min = today;
    dateInput.value = today;

    // 2. Trigger End Date Calc immediately
    calculateEndDate(today);

    // 3. Listener for Date Change
    dateInput.addEventListener('change', (e) => {
        calculateEndDate(e.target.value);
        checkStartButton();
    });

    // 4. Listener for "Enter" key on Habit Input
    document.getElementById('habit-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addHabitToList();
    });

    checkStartButton();
}

// FIXED: Format explicitly as dd-mm-yyyy
function calculateEndDate(startDateStr) {
    if (!startDateStr) return;
    
    const date = new Date(startDateStr);
    date.setDate(date.getDate() + 20); // Add 20 days (Total 21 days)
    
    // Explicitly format parts
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0'); // Months are 0-indexed
    const year = date.getFullYear();
    
    document.getElementById('end-date-display').innerText = `Cycle Ends on: ${day}-${month}-${year}`;
}

function addHabitToList() {
    const input = document.getElementById('habit-input');
    const name = input.value.trim();

    if (name) {
        tempHabits.push(name);
        
        const li = document.createElement('li');
        li.innerText = name;
        document.getElementById('habit-preview-list').appendChild(li);
        
        input.value = '';
        checkStartButton();
    }
}

function checkStartButton() {
    const date = document.getElementById('start-date').value;
    const btn = document.getElementById('start-btn');
    btn.disabled = !(date && tempHabits.length > 0);
}

function startChallenge() {
    const startStr = document.getElementById('start-date').value;
    
    currentData.active = true;
    currentData.startDate = startStr;
    currentData.habits = [...tempHabits];
    currentData.progress = [];

    // Generate 21 Days
    let current = new Date(startStr);
    for(let i=0; i<21; i++) {
        // Store pure ISO date for comparison logic later
        const isoDate = current.toISOString().split('T')[0];
        
        // Display Date (e.g., "16 Jan")
        const dateOptions = { day: 'numeric', month: 'short' };
        const displayDate = current.toLocaleDateString('en-GB', dateOptions);

        currentData.progress.push({
            dayNum: i + 1,
            isoDate: isoDate, // Storing YYYY-MM-DD for logic
            displayDate: displayDate, // Storing "16 Jan" for UI
            checks: new Array(tempHabits.length).fill(false)
        });

        current.setDate(current.getDate() + 1);
    }

    saveUserData();
    updateDashboard();
}

// === 5. RENDER TABLE (With Auto-Scroll) ===
function renderTable() {
    const table = document.getElementById('tracker-table');
    table.innerHTML = '';

    // HEADER ROW
    const thead = document.createElement('thead');
    const headerRow = document.createElement('tr');
    headerRow.innerHTML = '<th>Habits</th>'; // Corner

    // Get Today's Date String for comparison
    const todayStr = new Date().toISOString().split('T')[0];
    let todayIndex = -1;

    // Loop through stored progress
    currentData.progress.forEach((day, index) => {
        const th = document.createElement('th');
        th.innerText = day.displayDate; // "16 Jan"
        
        // Check if this column is Today
        if (day.isoDate === todayStr) {
            th.classList.add('is-today'); // Add class for highlighting
            todayIndex = index;
        }

        headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);

    // BODY (Habit Rows)
    const tbody = document.createElement('tbody');

    currentData.habits.forEach((habitName, hIndex) => {
        const tr = document.createElement('tr');
        
        const tdName = document.createElement('td');
        tdName.innerText = habitName;
        tr.appendChild(tdName);

        currentData.progress.forEach((day, dIndex) => {
            const td = document.createElement('td');
            
            // Highlight today's column in body too
            if (day.isoDate === todayStr) {
                td.classList.add('is-today-cell');
            }

            const chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.checked = day.checks[hIndex];
            
            chk.onclick = () => {
                currentData.progress[dIndex].checks[hIndex] = chk.checked;
                saveUserData();
            };
            
            td.appendChild(chk);
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });

    // FOOTER ROW (Add New Habit)
    const addRow = document.createElement('tr');
    addRow.className = 'add-row';

    const controlTd = document.createElement('td');
    controlTd.className = 'add-habit-cell';
    
    const inputMid = document.createElement('input');
    inputMid.type = 'text';
    inputMid.placeholder = 'New habit...';
    inputMid.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') confirmAddMidCycle(inputMid);
    });

    const btnAdd = document.createElement('button');
    btnAdd.innerText = 'Add';
    btnAdd.onclick = () => confirmAddMidCycle(inputMid);

    controlTd.appendChild(inputMid);
    controlTd.appendChild(btnAdd);
    addRow.appendChild(controlTd);

    // Empty cells
    for(let i=0; i<21; i++) {
        const emptyTd = document.createElement('td');
        addRow.appendChild(emptyTd);
    }

    tbody.appendChild(addRow);
    table.appendChild(tbody);
    
    // TRIGGER AUTO SCROLL
    setTimeout(() => scrollToToday(), 100);
}

// === NEW FUNCTION: AUTO SCROLL ===
function scrollToToday() {
    const container = document.querySelector('.table-container');
    const todayHeader = document.querySelector('.is-today');

    if (container && todayHeader) {
        // Calculate position: (Header Left Position) - (Sticky Column Width) - (Some padding)
        const scrollPosition = todayHeader.offsetLeft - 200; 
        
        container.scrollTo({
            left: scrollPosition,
            behavior: 'smooth'
        });
    }
}

// === 6. PROGRESS ===
function updateProgress() {
    let total = 0;
    let checked = 0;

    currentData.progress.forEach(day => {
        day.checks.forEach(c => {
            total++;
            if(c) checked++;
        });
    });

    const pct = total === 0 ? 0 : Math.round((checked / total) * 100);
    const bar = document.getElementById('progress-fill');
    
    bar.style.width = `${pct}%`;
    document.getElementById('progress-text').innerText = `${pct}%`;

    // Color Logic
    if(pct < 30) bar.style.backgroundColor = '#ef4444'; // Red
    else if(pct < 70) bar.style.backgroundColor = '#3b82f6'; // Blue
    else bar.style.backgroundColor = '#10b981'; // Green
}

function deleteChallenge() {
    if(confirm("Are you sure you want to delete this cycle?")) {
        currentData = { active: false, startDate: null, habits: [], progress: [] };
        saveUserData();
        updateDashboard();
    }
}