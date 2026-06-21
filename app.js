// KU SCHEDULER - MAIN JAVASCRIPT LOGIC

// ----------------------------------------------------
// 1. APPLICATION STATE
// ----------------------------------------------------
let state = {
  currentUser: null,
  timetableRegistered: false,
  homeworkRegistered: false,
  examRegistered: false,
  
  timetableSemester: "2026학년도 1학기",
  timetableName: "2026학년도 1학기 기본 시간표",
  
  classes: [],     // { id, name, professor, room, day, startTime, duration, colorIndex }
  homeworks: [],   // { id, classId, className, title, desc, dueDate, dueTime, priority, fileName, completed }
  exams: [],       // { id, classId, className, title, date, time, location }
};

// Temp Wizard States
let tempClasses = [];
let timetableWizardStep = 1;
let homeworkWizardStep = 1;
let examWizardStep = 1;
let uploadedFileTemp = null;

// Calendar State
let currentDate = new Date(2026, 5, 21); // Default to current mock date: June 21, 2026

// Color list matching style.css (subject-color-X)
const COLOR_PALETTES = [
  { index: 0, hex: "#3b82f6", name: "블루" },
  { index: 1, hex: "#ef4444", name: "크림슨" },
  { index: 2, hex: "#10b981", name: "에메랄드" },
  { index: 3, hex: "#f59e0b", name: "옐로우" },
  { index: 4, hex: "#8b5cf6", name: "퍼플" },
  { index: 5, hex: "#ec4899", name: "핑크" },
  { index: 6, hex: "#06b6d4", name: "시안" },
  { index: 7, hex: "#f97316", name: "오렌지" },
];

const MOCK_CLASSES = [
  { id: "class_1", name: "알고리즘", professor: "김민재 교수님", room: "우정정보관 604호", day: "월", startTime: "1", duration: "2", colorIndex: 1 },
  { id: "class_2", name: "데이터베이스", professor: "이철수 교수님", room: "신공학관 312호", day: "화", startTime: "3", duration: "1", colorIndex: 4 },
  { id: "class_3", name: "컴퓨터네트워크", professor: "박영희 교수님", room: "창의관 201호", day: "수", startTime: "2", duration: "2", colorIndex: 2 }
];

const MOCK_HOMEWORKS = [
  { id: "hw_1", classId: "class_1", className: "알고리즘", title: "알고리즘 과제 1 (DP 풀이)", desc: "백준 알고리즘 문제집 풀고 PDF 제출", dueDate: "2026-06-25", dueTime: "23:59", priority: "high", fileName: "algorithm_hw1.pdf", completed: false },
  { id: "hw_2", classId: "class_3", className: "컴퓨터네트워크", title: "Wireshark 패킷 분석 과제", desc: "패킷을 덤프하고 TCP 3-way handshake 과정을 서술할 것", dueDate: "2026-06-28", dueTime: "23:59", priority: "medium", fileName: null, completed: false }
];

const MOCK_EXAMS = [
  { id: "exam_1", classId: "class_2", className: "데이터베이스", title: "데이터베이스 중간고사", date: "2026-06-24", time: "12:00", location: "신공학관 312호" }
];


// ----------------------------------------------------
// 2. INITIALIZATION & LIFECYCLE
// ----------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  loadStateFromLocalStorage();
  initializeEventListeners();
  renderSetupBanner();
  renderDashboardStats();
  renderAgendaList();
  lucide.createIcons();
});

// Load from LocalStorage
function loadStateFromLocalStorage() {
  const savedState = localStorage.getItem("ku_scheduler_state");
  if (savedState) {
    state = JSON.parse(savedState);
  } else {
    // Fresh state with demo settings
    state.currentUser = null;
    state.timetableRegistered = false;
    state.homeworkRegistered = false;
    state.examRegistered = false;
    state.classes = [];
    state.homeworks = [];
    state.exams = [];
  }
}

// Save to LocalStorage
function saveStateToLocalStorage() {
  localStorage.setItem("ku_scheduler_state", JSON.stringify(state));
}

// Reset data helper
function resetAllData() {
  state.timetableRegistered = false;
  state.homeworkRegistered = false;
  state.examRegistered = false;
  state.classes = [];
  state.homeworks = [];
  state.exams = [];
  saveStateToLocalStorage();
  renderSetupBanner();
  renderDashboardStats();
  renderAgendaList();
  renderTimetableGrid();
  renderCalendarGrid();
  updateSelectOptions();
}

// ----------------------------------------------------
// 3. UI ELEMENT NAVIGATION CONTROLLER
// ----------------------------------------------------
function switchScreen(targetScreenId) {
  const screens = document.querySelectorAll(".screen");
  screens.forEach(screen => {
    screen.classList.remove("active");
  });
  
  const target = document.getElementById(targetScreenId);
  if (target) {
    target.classList.add("active");
  }
  
  // Re-run icons update just in case new components were loaded
  setTimeout(() => lucide.createIcons(), 50);
}

function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add("active");
    document.body.style.overflow = "hidden"; // Disable scroll behind modal
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove("active");
    document.body.style.overflow = ""; // Re-enable scroll
  }
}

// ----------------------------------------------------
// 4. EVENT LISTENERS
// ----------------------------------------------------
function initializeEventListeners() {
  // Login Form Submission
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const usernameVal = document.getElementById("username").value.trim();
      state.currentUser = usernameVal || "202612345";
      saveStateToLocalStorage();
      
      // Update displayed name
      document.getElementById("display-user-name").textContent = "김고대"; // For demo
      
      switchScreen("dashboard-screen");
      renderSetupBanner();
      renderDashboardStats();
      renderAgendaList();
      updateSelectOptions();
    });
  }

  // Logout Button
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      state.currentUser = null;
      saveStateToLocalStorage();
      switchScreen("login-screen");
    });
  }

  // Check login state on reload
  if (state.currentUser) {
    switchScreen("dashboard-screen");
    document.getElementById("display-user-name").textContent = "김고대";
  } else {
    switchScreen("login-screen");
  }

  // Banner dynamic action buttons triggers
  document.getElementById("btn-trigger-timetable").addEventListener("click", () => {
    startTimetableWizard();
  });
  document.getElementById("btn-trigger-homework").addEventListener("click", () => {
    startHomeworkWizard();
  });
  document.getElementById("btn-trigger-exam").addEventListener("click", () => {
    startExamWizard();
  });

  // Calendar Dashboard Trigger
  document.getElementById("btn-open-calendar").addEventListener("click", () => {
    switchScreen("calendar-screen");
    renderTimetableGrid();
    renderCalendarGrid();
  });

  // Back to dashboard
  document.getElementById("btn-back-to-dashboard").addEventListener("click", () => {
    switchScreen("dashboard-screen");
    renderDashboardStats();
    renderAgendaList();
  });

  // View switches in Calendar Screen
  document.getElementById("toggle-view-timetable").addEventListener("click", (e) => {
    document.getElementById("toggle-view-calendar").classList.remove("active");
    e.target.classList.add("active");
    document.getElementById("calendar-view").classList.remove("active");
    document.getElementById("timetable-view").classList.add("active");
    renderTimetableGrid();
  });
  
  document.getElementById("toggle-view-calendar").addEventListener("click", (e) => {
    document.getElementById("toggle-view-timetable").classList.remove("active");
    e.target.classList.add("active");
    document.getElementById("timetable-view").classList.remove("active");
    document.getElementById("calendar-view").classList.add("active");
    renderCalendarGrid();
  });

  // Reset timetable in timetable view
  document.getElementById("btn-reset-timetable").addEventListener("click", () => {
    if (confirm("정말로 모든 시간표와 과제, 시험 데이터를 초기화하시겠습니까?")) {
      resetAllData();
      alert("데이터가 초기화되었습니다.");
    }
  });

  // Timetable wizard buttons
  document.getElementById("btn-time-prev").addEventListener("click", () => navigateTimetableWizard(-1));
  document.getElementById("btn-time-next").addEventListener("click", () => navigateTimetableWizard(1));
  document.getElementById("btn-add-class-temp").addEventListener("click", addClassToTempList);

  // Homework wizard buttons
  document.getElementById("btn-hw-prev").addEventListener("click", () => navigateHomeworkWizard(-1));
  document.getElementById("btn-hw-next").addEventListener("click", () => navigateHomeworkWizard(1));

  // Exam wizard buttons
  document.getElementById("btn-exam-prev").addEventListener("click", () => navigateExamWizard(-1));
  document.getElementById("btn-exam-next").addEventListener("click", () => navigateExamWizard(1));

  // Calendar navigation
  document.getElementById("btn-prev-month").addEventListener("click", () => changeMonth(-1));
  document.getElementById("btn-next-month").addEventListener("click", () => changeMonth(1));

  // Quick Action Buttons
  document.getElementById("btn-add-class-quick").addEventListener("click", () => {
    startTimetableWizard();
  });
  document.getElementById("btn-sidebar-add-homework").addEventListener("click", () => {
    startHomeworkWizard();
  });
  document.getElementById("btn-sidebar-add-exam").addEventListener("click", () => {
    startExamWizard();
  });

  // File Upload 시뮬레이션
  const fileDropZone = document.getElementById("file-drop-zone");
  const fileInput = document.getElementById("hw-file-input");
  const filePreviewArea = document.getElementById("file-preview-area");
  const uploadedFileName = document.getElementById("uploaded-file-name");
  const btnRemoveFile = document.getElementById("btn-remove-file");

  fileDropZone.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", (e) => {
    if (e.target.files.length > 0) {
      handleUploadedFile(e.target.files[0]);
    }
  });

  fileDropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    fileDropZone.classList.add("dragover");
  });
  fileDropZone.addEventListener("dragleave", () => {
    fileDropZone.classList.remove("dragover");
  });
  fileDropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    fileDropZone.classList.remove("dragover");
    if (e.dataTransfer.files.length > 0) {
      handleUploadedFile(e.dataTransfer.files[0]);
    }
  });

  btnRemoveFile.addEventListener("click", (e) => {
    e.stopPropagation();
    uploadedFileTemp = null;
    fileInput.value = "";
    filePreviewArea.style.display = "none";
    document.querySelector(".upload-icon").style.display = "inline-block";
    document.querySelector(".upload-text").style.display = "block";
    document.querySelector(".upload-sub").style.display = "block";
  });

  function handleUploadedFile(file) {
    uploadedFileTemp = file.name;
    uploadedFileName.textContent = file.name + ` (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
    filePreviewArea.style.display = "flex";
    document.querySelector(".upload-icon").style.display = "none";
    document.querySelector(".upload-text").style.display = "none";
    document.querySelector(".upload-sub").style.display = "none";
  }

  // Delete & Complete Event Logic
  document.getElementById("btn-delete-event").addEventListener("click", () => {
    const eventId = document.getElementById("modal-event-detail").dataset.eventId;
    const eventType = document.getElementById("modal-event-detail").dataset.eventType;
    if (confirm("정말로 이 일정을 삭제하시겠습니까?")) {
      deleteEvent(eventType, eventId);
      closeModal("modal-event-detail");
    }
  });

  document.getElementById("btn-complete-homework").addEventListener("click", () => {
    const eventId = document.getElementById("modal-event-detail").dataset.eventId;
    toggleHomeworkComplete(eventId);
    closeModal("modal-event-detail");
  });
}

// ----------------------------------------------------
// 5. BANNER DYNAMIC CONTROL (Requirement 2)
// ----------------------------------------------------
function renderSetupBanner() {
  const banner = document.getElementById("setup-banner");
  const actionsContainer = document.getElementById("banner-actions");
  
  const btnTime = document.getElementById("btn-trigger-timetable");
  const btnHw = document.getElementById("btn-trigger-homework");
  const btnExam = document.getElementById("btn-trigger-exam");

  const indTime = document.getElementById("indicator-timetable");
  const indHw = document.getElementById("indicator-homework");
  const indExam = document.getElementById("indicator-exam");

  // Step indicator classes update
  updateIndicator(indTime, state.timetableRegistered);
  updateIndicator(indHw, state.homeworkRegistered);
  updateIndicator(indExam, state.examRegistered);

  // Dynamic buttons display (Condition: ONLY show NOT registered, in order: timetable -> homework -> exam)
  // We check step-by-step
  btnTime.style.display = "none";
  btnHw.style.display = "none";
  btnExam.style.display = "none";

  let firstUnregistered = null;

  if (!state.timetableRegistered) {
    btnTime.style.display = "inline-flex";
    firstUnregistered = "timetable";
  } else if (!state.homeworkRegistered) {
    btnHw.style.display = "inline-flex";
    firstUnregistered = "homework";
  } else if (!state.examRegistered) {
    btnExam.style.display = "inline-flex";
    firstUnregistered = "exam";
  }

  // If everything is registered, hide the whole setup banner card
  if (state.timetableRegistered && state.homeworkRegistered && state.examRegistered) {
    banner.style.display = "none";
  } else {
    banner.style.display = "grid";
  }

  // Helper
  function updateIndicator(el, isDone) {
    if (isDone) {
      el.className = "step-badge done";
    } else {
      el.className = "step-badge active";
    }
  }
}

// ----------------------------------------------------
// 6. DASHBOARD GENERAL RENDERERS
// ----------------------------------------------------
function renderDashboardStats() {
  document.getElementById("stat-class-count").textContent = state.classes.length;
  
  const activeHw = state.homeworks.filter(h => !h.completed).length;
  document.getElementById("stat-homework-count").textContent = activeHw;
  
  document.getElementById("stat-exam-count").textContent = state.exams.length;
}

function renderAgendaList() {
  const container = document.getElementById("quick-agenda-list");
  container.innerHTML = "";

  // Combine homeworks and exams for simple scheduling list
  let agendaItems = [];

  state.homeworks.forEach(hw => {
    agendaItems.push({
      id: hw.id,
      type: "homework",
      className: hw.className,
      title: hw.title,
      dueRaw: `${hw.dueDate}T${hw.dueTime}`,
      dueText: `${hw.dueDate} ${hw.dueTime} 마감`,
      priority: hw.priority,
      completed: hw.completed
    });
  });

  state.exams.forEach(ex => {
    agendaItems.push({
      id: ex.id,
      type: "exam",
      className: ex.className,
      title: ex.title,
      dueRaw: `${ex.date}T${ex.time}`,
      dueText: `${ex.date} ${ex.time} 시험`,
      priority: "high", // Exams are always high priority
      completed: false
    });
  });

  // Sort by date/time ascending
  agendaItems.sort((a, b) => new Date(a.dueRaw) - new Date(b.dueRaw));

  if (agendaItems.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="calendar-check"></i>
        <p>등록된 일정이 없습니다. 시간표와 과제, 시험 일정을 등록해 보세요!</p>
      </div>`;
    lucide.createIcons();
    return;
  }

  agendaItems.forEach(item => {
    const isOverdue = new Date(item.dueRaw) < new Date() && !item.completed;
    
    let priorityClass = "";
    let priorityText = "";
    if (item.priority === "high") { priorityClass = "text-danger"; priorityText = "[중요]"; }
    else if (item.priority === "medium") { priorityClass = "text-warning"; priorityText = "[보통]"; }
    
    let completeStyle = item.completed ? "style='opacity: 0.5; text-decoration: line-through;'" : "";

    const itemEl = document.createElement("div");
    itemEl.className = "agenda-item";
    itemEl.innerHTML = `
      <div class="agenda-left" ${completeStyle}>
        <div class="agenda-title">
          <span class="${priorityClass} font-bold">${priorityText}</span> ${item.title}
        </div>
        <div class="agenda-sub">
          <span class="agenda-tag ${item.type === 'homework' ? 'tag-homework' : 'tag-exam'}">${item.type === 'homework' ? '과제' : '시험'}</span>
          <span>${item.className}</span>
        </div>
      </div>
      <div class="agenda-right">
        <span class="agenda-due ${isOverdue ? 'urgent' : ''}">${item.dueText}</span>
      </div>
    `;

    itemEl.addEventListener("click", () => {
      openEventDetail(item.type, item.id);
    });

    container.appendChild(itemEl);
  });
}

// Update option lists dynamically for wizards
function updateSelectOptions() {
  const hwSelect = document.getElementById("hw-class-select");
  const examSelect = document.getElementById("exam-class-select");

  let optionsHTML = "";
  if (state.classes.length === 0) {
    optionsHTML = "<option value=''>-- 과목을 먼저 등록해야 합니다 --</option>";
  } else {
    optionsHTML = "<option value=''>-- 과목 선택 --</option>";
    state.classes.forEach(cls => {
      optionsHTML += `<option value="${cls.id}">${cls.name} (${cls.professor || '담당교수 없음'})</option>`;
    });
  }

  if (hwSelect) hwSelect.innerHTML = optionsHTML;
  if (examSelect) examSelect.innerHTML = optionsHTML;
}


// ----------------------------------------------------
// 7. TIMETABLE WIZARD SYSTEM (Requirement 3)
// ----------------------------------------------------
function startTimetableWizard() {
  tempClasses = [...state.classes]; // Load existing to modify if any
  timetableWizardStep = 1;
  updateTimetableWizardStepUI();
  openModal("modal-wizard-timetable");
}

function navigateTimetableWizard(direction) {
  // Validation before going next
  if (direction === 1) {
    if (timetableWizardStep === 3 && tempClasses.length === 0) {
      alert("최소 한 개 이상의 과목을 입력 및 추가해 주셔야 합니다.");
      return;
    }
  }

  timetableWizardStep += direction;

  // Final Step check (Save)
  if (timetableWizardStep > 5) {
    saveTimetableData();
    closeModal("modal-wizard-timetable");
    return;
  }

  updateTimetableWizardStepUI();
}

function updateTimetableWizardStepUI() {
  // Toggle steps visibility
  for (let i = 1; i <= 5; i++) {
    const stepEl = document.getElementById(`time-step-${i}`);
    if (i === timetableWizardStep) {
      stepEl.classList.add("step-active");
    } else {
      stepEl.classList.remove("step-active");
    }
  }

  // Indicator & progress
  document.getElementById("time-step-indicator").textContent = timetableWizardStep;
  document.getElementById("time-progress").style.width = `${(timetableWizardStep / 5) * 100}%`;

  // Buttons label & disabled state
  const prevBtn = document.getElementById("btn-time-prev");
  const nextBtn = document.getElementById("btn-time-next");

  prevBtn.disabled = timetableWizardStep === 1;

  if (timetableWizardStep === 5) {
    nextBtn.innerHTML = "<span>저장 및 완료</span><i data-lucide='check'></i>";
    // Load summary
    document.getElementById("summary-timetable-name").textContent = document.getElementById("timetable-name").value;
    document.getElementById("summary-timetable-semester").textContent = document.getElementById("timetable-semester").value;
    document.getElementById("summary-timetable-classes").textContent = tempClasses.length;
  } else {
    nextBtn.innerHTML = "<span>다음</span><i data-lucide='arrow-right'></i>";
  }

  // Step 4 color picking rendering
  if (timetableWizardStep === 4) {
    renderColorAssignmentList();
  }

  renderTempClassesList();
  lucide.createIcons();
}

// Temporary Class Add
function addClassToTempList() {
  const name = document.getElementById("class-name").value.trim();
  const professor = document.getElementById("class-professor").value.trim();
  const room = document.getElementById("class-room").value.trim();
  const day = document.getElementById("class-day").value;
  const startTime = document.getElementById("class-start-time").value;
  const duration = document.getElementById("class-duration").value;

  if (!name) {
    alert("과목명을 입력해 주세요.");
    return;
  }

  // Check collision in temp list
  const hasCollision = tempClasses.some(c => {
    if (c.day !== day) return false;
    const cStart = parseInt(c.startTime);
    const cEnd = cStart + parseInt(c.duration) - 1;
    const nStart = parseInt(startTime);
    const nEnd = nStart + parseInt(duration) - 1;
    return (nStart <= cEnd && nEnd >= cStart);
  });

  if (hasCollision) {
    alert("해당 요일/시간대에 이미 추가된 다른 과목이 있습니다. 겹치는 요일 및 시간을 피해주세요.");
    return;
  }

  // Add item (Assign default colorIndex based on current list length)
  const colorIndex = tempClasses.length % 8;

  tempClasses.push({
    id: `class_${Date.now()}_${Math.floor(Math.random()*1000)}`,
    name,
    professor,
    room,
    day,
    startTime,
    duration,
    colorIndex
  });

  // Clear inputs
  document.getElementById("class-name").value = "";
  document.getElementById("class-professor").value = "";
  document.getElementById("class-room").value = "";

  renderTempClassesList();
  alert(`'${name}' 과목이 임시 추가되었습니다.`);
}

function removeTempClass(id) {
  tempClasses = tempClasses.filter(c => c.id !== id);
  renderTempClassesList();
}

function renderTempClassesList() {
  const container = document.getElementById("temp-classes-list");
  const countSpan = document.getElementById("temp-class-count");

  countSpan.textContent = tempClasses.length;

  if (tempClasses.length === 0) {
    container.innerHTML = `<p class="empty-text">등록된 과목이 없습니다. 아래 정보를 입력해 과목을 추가하세요.</p>`;
    return;
  }

  container.innerHTML = "";
  tempClasses.forEach(c => {
    const item = document.createElement("div");
    item.className = "temp-class-item";
    item.innerHTML = `
      <div class="temp-class-info">
        <span class="temp-class-name">${c.name}</span>
        <span class="temp-class-meta">${c.professor || '교수미정'} | ${c.room || '강의실미정'} | ${c.day}요일 ${c.startTime}교시(${c.duration}h)</span>
      </div>
      <button type="button" class="btn-icon" style="color:var(--danger);" onclick="removeTempClass('${c.id}')">
        <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
      </button>
    `;
    container.appendChild(item);
  });
  lucide.createIcons();
}

// Step 4 Color Assignment Render
function renderColorAssignmentList() {
  const container = document.getElementById("color-assignment-list");
  if (tempClasses.length === 0) {
    container.innerHTML = `<p class="empty-text">과목이 아직 추가되지 않았습니다. 이전 단계로 돌아가 과목을 추가해 주세요.</p>`;
    return;
  }

  container.innerHTML = "";
  tempClasses.forEach((c, idx) => {
    const item = document.createElement("div");
    item.className = "color-assign-item";
    
    // Create color selector dots HTML
    let paletteHTML = "";
    COLOR_PALETTES.forEach(p => {
      const isSelected = c.colorIndex === p.index ? "selected" : "";
      paletteHTML += `
        <div class="color-dot-option ${isSelected}" 
             style="background-color: ${p.hex};" 
             onclick="assignColorToTempClass('${c.id}', ${p.index})">
        </div>`;
    });

    item.innerHTML = `
      <div class="class-info">
        <strong style="color: ${COLOR_PALETTES[c.colorIndex].hex}">${c.name}</strong>
        <div style="font-size:0.75rem; color:var(--text-muted);">${c.day}요일 ${c.startTime}교시</div>
      </div>
      <div class="color-picker-grid">
        ${paletteHTML}
      </div>
    `;
    container.appendChild(item);
  });
}

function assignColorToTempClass(classId, colorIndex) {
  const target = tempClasses.find(c => c.id === classId);
  if (target) {
    target.colorIndex = colorIndex;
    renderColorAssignmentList();
  }
}

// Final Save
function saveTimetableData() {
  state.classes = [...tempClasses];
  state.timetableSemester = document.getElementById("timetable-semester").value;
  state.timetableName = document.getElementById("timetable-name").value;
  state.timetableRegistered = true;

  saveStateToLocalStorage();
  renderSetupBanner();
  renderDashboardStats();
  renderAgendaList();
  updateSelectOptions();
  alert("시간표가 성공적으로 저장되었습니다!");
}


// ----------------------------------------------------
// 8. HOMEWORK WIZARD SYSTEM (Requirement 4)
// ----------------------------------------------------
function startHomeworkWizard() {
  if (!state.timetableRegistered) {
    alert("시간표를 먼저 등록해야 과제를 연결할 수 있습니다.");
    return;
  }
  homeworkWizardStep = 1;
  uploadedFileTemp = null;
  
  // Clear inputs
  document.getElementById("hw-class-select").value = "";
  document.getElementById("hw-title").value = "";
  document.getElementById("hw-desc").value = "";
  
  // Default date to next week
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  document.getElementById("hw-due-date").value = nextWeek.toISOString().substring(0, 10);
  
  // Reset file zone UI
  document.getElementById("file-preview-area").style.display = "none";
  document.querySelector(".upload-icon").style.display = "inline-block";
  document.querySelector(".upload-text").style.display = "block";
  document.querySelector(".upload-sub").style.display = "block";

  updateHomeworkWizardStepUI();
  updateSelectOptions();
  openModal("modal-wizard-homework");
}

function navigateHomeworkWizard(direction) {
  // Validation
  if (direction === 1) {
    if (homeworkWizardStep === 1 && !document.getElementById("hw-class-select").value) {
      alert("연관 과목을 선택해주세요.");
      return;
    }
    if (homeworkWizardStep === 2 && !document.getElementById("hw-title").value.trim()) {
      alert("과제명을 입력해주세요.");
      return;
    }
    if (homeworkWizardStep === 4 && (!document.getElementById("hw-due-date").value || !document.getElementById("hw-due-time").value)) {
      alert("마감 일시를 선택해주세요.");
      return;
    }
  }

  homeworkWizardStep += direction;

  if (homeworkWizardStep > 7) {
    saveHomeworkData();
    closeModal("modal-wizard-homework");
    return;
  }

  updateHomeworkWizardStepUI();
}

function updateHomeworkWizardStepUI() {
  for (let i = 1; i <= 7; i++) {
    const stepEl = document.getElementById(`hw-step-${i}`);
    if (i === homeworkWizardStep) {
      stepEl.classList.add("step-active");
    } else {
      stepEl.classList.remove("step-active");
    }
  }

  document.getElementById("hw-step-indicator").textContent = homeworkWizardStep;
  document.getElementById("hw-progress").style.width = `${(homeworkWizardStep / 7) * 100}%`;

  const prevBtn = document.getElementById("btn-hw-prev");
  const nextBtn = document.getElementById("btn-hw-next");

  prevBtn.disabled = homeworkWizardStep === 1;

  if (homeworkWizardStep === 7) {
    nextBtn.innerHTML = "<span>과제 저장</span><i data-lucide='check'></i>";
    
    // Fill summary
    const classSelect = document.getElementById("hw-class-select");
    const className = classSelect.options[classSelect.selectedIndex].text;
    const priorityVal = document.querySelector("input[name='hw-priority']:checked").value;
    let priorityText = "보통";
    if (priorityVal === "low") priorityText = "낮음";
    else if (priorityVal === "high") priorityText = "높음";

    document.getElementById("summary-hw-class").textContent = className;
    document.getElementById("summary-hw-title").textContent = document.getElementById("hw-title").value;
    document.getElementById("summary-hw-due").textContent = `${document.getElementById("hw-due-date").value} ${document.getElementById("hw-due-time").value}`;
    document.getElementById("summary-hw-priority").textContent = priorityText;
    document.getElementById("summary-hw-file").textContent = uploadedFileTemp || "없음";
  } else {
    nextBtn.innerHTML = "<span>다음</span><i data-lucide='arrow-right'></i>";
  }
  lucide.createIcons();
}

function saveHomeworkData() {
  const classId = document.getElementById("hw-class-select").value;
  const classObj = state.classes.find(c => c.id === classId);
  const className = classObj ? classObj.name : "미지정 과목";
  const title = document.getElementById("hw-title").value.trim();
  const desc = document.getElementById("hw-desc").value.trim();
  const dueDate = document.getElementById("hw-due-date").value;
  const dueTime = document.getElementById("hw-due-time").value;
  const priority = document.querySelector("input[name='hw-priority']:checked").value;

  state.homeworks.push({
    id: `hw_${Date.now()}`,
    classId,
    className,
    title,
    desc,
    dueDate,
    dueTime,
    priority,
    fileName: uploadedFileTemp,
    completed: false
  });

  state.homeworkRegistered = true;
  saveStateToLocalStorage();
  renderSetupBanner();
  renderDashboardStats();
  renderAgendaList();
  alert("과제가 정상적으로 등록되었습니다!");
}


// ----------------------------------------------------
// 9. EXAM WIZARD SYSTEM (Requirement 5)
// ----------------------------------------------------
function startExamWizard() {
  if (!state.timetableRegistered) {
    alert("시간표를 먼저 등록해야 시험 일정을 연결할 수 있습니다.");
    return;
  }
  examWizardStep = 1;

  // Clear inputs
  document.getElementById("exam-class-select").value = "";
  document.getElementById("exam-title").value = "";
  
  // Date default to 2 weeks later
  const twoWeeksLater = new Date();
  twoWeeksLater.setDate(twoWeeksLater.getDate() + 14);
  document.getElementById("exam-date").value = twoWeeksLater.toISOString().substring(0, 10);
  document.getElementById("exam-location").value = "";

  updateExamWizardStepUI();
  updateSelectOptions();
  openModal("modal-wizard-exam");
}

function navigateExamWizard(direction) {
  // Validation
  if (direction === 1) {
    if (examWizardStep === 1 && !document.getElementById("exam-class-select").value) {
      alert("연관 과목을 선택해주세요.");
      return;
    }
    if (examWizardStep === 2 && !document.getElementById("exam-title").value.trim()) {
      alert("시험명을 입력해주세요.");
      return;
    }
    if (examWizardStep === 3 && !document.getElementById("exam-date").value) {
      alert("시험 날짜를 선택해주세요.");
      return;
    }
    if (examWizardStep === 4 && !document.getElementById("exam-time").value) {
      alert("시험 시작 시간을 입력해주세요.");
      return;
    }
    if (examWizardStep === 5 && !document.getElementById("exam-location").value.trim()) {
      alert("시험 장소를 입력해주세요.");
      return;
    }
  }

  examWizardStep += direction;

  if (examWizardStep > 6) {
    saveExamData();
    closeModal("modal-wizard-exam");
    return;
  }

  updateExamWizardStepUI();
}

function updateExamWizardStepUI() {
  for (let i = 1; i <= 6; i++) {
    const stepEl = document.getElementById(`exam-step-${i}`);
    if (i === examWizardStep) {
      stepEl.classList.add("step-active");
    } else {
      stepEl.classList.remove("step-active");
    }
  }

  document.getElementById("exam-step-indicator").textContent = examWizardStep;
  document.getElementById("exam-progress").style.width = `${(examWizardStep / 6) * 100}%`;

  const prevBtn = document.getElementById("btn-exam-prev");
  const nextBtn = document.getElementById("btn-exam-next");

  prevBtn.disabled = examWizardStep === 1;

  if (examWizardStep === 6) {
    nextBtn.innerHTML = "<span>시험 일정 저장</span><i data-lucide='check'></i>";
    
    // Fill summary
    const classSelect = document.getElementById("exam-class-select");
    const className = classSelect.options[classSelect.selectedIndex].text;

    document.getElementById("summary-exam-class").textContent = className;
    document.getElementById("summary-exam-title").textContent = document.getElementById("exam-title").value;
    document.getElementById("summary-exam-datetime").textContent = `${document.getElementById("exam-date").value} ${document.getElementById("exam-time").value}`;
    document.getElementById("summary-exam-location").textContent = document.getElementById("exam-location").value;
  } else {
    nextBtn.innerHTML = "<span>다음</span><i data-lucide='arrow-right'></i>";
  }
  lucide.createIcons();
}

function saveExamData() {
  const classId = document.getElementById("exam-class-select").value;
  const classObj = state.classes.find(c => c.id === classId);
  const className = classObj ? classObj.name : "미지정 과목";
  const title = document.getElementById("exam-title").value.trim();
  const date = document.getElementById("exam-date").value;
  const time = document.getElementById("exam-time").value;
  const location = document.getElementById("exam-location").value.trim();

  state.exams.push({
    id: `exam_${Date.now()}`,
    classId,
    className,
    title,
    date,
    time,
    location
  });

  state.examRegistered = true;
  saveStateToLocalStorage();
  renderSetupBanner();
  renderDashboardStats();
  renderAgendaList();
  alert("시험 일정이 정상적으로 등록되었습니다!");
}


// ----------------------------------------------------
// 10. WEEKLY TIMETABLE RENDERING (Requirement 6)
// ----------------------------------------------------
function renderTimetableGrid() {
  const semesterTitle = document.getElementById("timetable-semester-title");
  if (semesterTitle) {
    semesterTitle.textContent = `${state.timetableSemester} - [${state.timetableName}]`;
  }

  const tbody = document.getElementById("timetable-grid-body");
  if (!tbody) return;
  tbody.innerHTML = "";

  const DAYS = ["월", "화", "수", "목", "금"];
  
  // Total 7 classes
  const TIME_SLOTS = [
    { index: "1", label: "1교시", time: "09:00 - 10:15" },
    { index: "2", label: "2교시", time: "10:30 - 11:45" },
    { index: "3", label: "3교시", time: "12:00 - 13:15" },
    { index: "4", label: "4교시", time: "13:30 - 14:45" },
    { index: "5", label: "5교시", time: "15:00 - 16:15" },
    { index: "6", label: "6교시", time: "16:30 - 17:45" },
    { index: "7", label: "7교시", time: "18:00 - 19:15" },
  ];

  // Helper grid to keep track of spanned cells [day][slot]
  let occupied = {};
  DAYS.forEach(d => {
    occupied[d] = {};
    for (let slot = 1; slot <= 7; slot++) {
      occupied[d][slot] = false;
    }
  });

  // Populate helper grid with classes
  state.classes.forEach(c => {
    const slotStart = parseInt(c.startTime);
    const duration = parseInt(c.duration);
    for (let i = 0; i < duration; i++) {
      if (occupied[c.day]) {
        occupied[c.day][slotStart + i] = c.id;
      }
    }
  });

  // Render rows
  TIME_SLOTS.forEach((slot, slotIdx) => {
    const tr = document.createElement("tr");
    
    // 1st column: Time
    tr.innerHTML = `
      <td class="timetable-time-cell">
        ${slot.label}
        <span class="time-detail">${slot.time}</span>
      </td>`;

    // Render cells for Mon-Fri
    DAYS.forEach(day => {
      const currentSlotIndex = slotIdx + 1;
      const occupierId = occupied[day][currentSlotIndex];

      if (occupierId) {
        // If there's a class spanning starting at this slot
        const classObj = state.classes.find(c => c.id === occupierId);
        
        if (classObj && parseInt(classObj.startTime) === currentSlotIndex) {
          const duration = parseInt(classObj.duration);
          const colorHex = COLOR_PALETTES[classObj.colorIndex]?.hex || "#A41F35";
          
          const td = document.createElement("td");
          td.rowSpan = duration;
          
          td.innerHTML = `
            <div class="timetable-class-card" style="background-color: ${colorHex}; border-left-color: ${COLOR_PALETTES[classObj.colorIndex]?.hex}">
              <div class="class-card-name">${classObj.name}</div>
              <div class="class-card-prof">${classObj.professor || ''}</div>
              <div class="class-card-room">${classObj.room || ''}</div>
            </div>
          `;

          td.addEventListener("click", () => {
            openClassDetail(classObj);
          });

          tr.appendChild(td);
        } else {
          // This cell is skipped because of a rowSpan from a previous row
          // Do nothing (don't append td)
        }
      } else {
        // Empty slot
        const td = document.createElement("td");
        td.innerHTML = "";
        tr.appendChild(td);
      }
    });

    tbody.appendChild(tr);
  });
}

// ----------------------------------------------------
// 11. MONTHLY CALENDAR RENDERING (Requirement 6)
// ----------------------------------------------------
function renderCalendarGrid() {
  const monthYearLabel = document.getElementById("calendar-month-year");
  if (!monthYearLabel) return;

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  monthYearLabel.textContent = `${year}년 ${month + 1}월`;

  const daysBody = document.getElementById("calendar-days-body");
  daysBody.innerHTML = "";

  // Get first day of month (0 = Sun, 1 = Mon...)
  const firstDayIndex = new Date(year, month, 1).getDay();
  
  // Get total days in month
  const totalDays = new Date(year, month + 1, 0).getDate();

  // Get total days in previous month
  const prevMonthTotalDays = new Date(year, month, 0).getDate();

  // Render previous month's trailing days
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const dayNum = prevMonthTotalDays - i;
    const dateStr = formatDateStr(year, month - 1, dayNum);
    daysBody.appendChild(createDayCell(dayNum, "prev-month", dateStr));
  }

  // Render current month's days
  for (let d = 1; d <= totalDays; d++) {
    const dateStr = formatDateStr(year, month, d);
    let classes = "calendar-day";
    
    // Check if Today (Mock date: 2026-06-21)
    if (year === 2026 && month === 5 && d === 21) {
      classes += " today";
    }

    daysBody.appendChild(createDayCell(d, classes, dateStr));
  }

  // Render next month's leading days to fill up the grid row (6 rows * 7 days = 42 cells total)
  const remainingCells = 42 - (firstDayIndex + totalDays);
  for (let n = 1; n <= remainingCells; n++) {
    const dateStr = formatDateStr(year, month + 1, n);
    daysBody.appendChild(createDayCell(n, "next-month", dateStr));
  }

  // Render Sidebar
  renderSidebarEvents();
}

function formatDateStr(y, m, d) {
  // Correctly handle under/overflow of months
  const date = new Date(y, m, d);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function createDayCell(dayNum, classNames, dateStr) {
  const cell = document.createElement("div");
  cell.className = `calendar-day ${classNames}`;
  cell.innerHTML = `<span class="calendar-day-num">${dayNum}</span>`;

  // Dynamic day-of-week calculation for timetable mapping
  const currentCellDate = new Date(dateStr);
  const dayOfWeekIndex = currentCellDate.getDay(); // 0: Sun, 1: Mon, ...
  const DAYS_MAP = ["일", "월", "화", "수", "목", "금", "토"];
  const dayStr = DAYS_MAP[dayOfWeekIndex];

  // Render events for this day
  const dayEventsContainer = document.createElement("div");
  dayEventsContainer.className = "day-events-pills";

  // 1. Regular Timetable classes (Only display as light pill indicators if it's weekday)
  if (dayOfWeekIndex >= 1 && dayOfWeekIndex <= 5) {
    const todayClasses = state.classes.filter(c => c.day === dayStr);
    todayClasses.forEach(cls => {
      const pill = document.createElement("div");
      pill.className = "event-pill";
      pill.style.backgroundColor = `rgba(${hexToRgb(COLOR_PALETTES[cls.colorIndex]?.hex || '#A41F35')}, 0.2)`;
      pill.style.color = COLOR_PALETTES[cls.colorIndex]?.hex || '#A41F35';
      pill.style.borderLeft = `2px solid ${COLOR_PALETTES[cls.colorIndex]?.hex}`;
      pill.innerHTML = `<span>${cls.name}</span>`;
      pill.title = `${cls.name} 수업 (${cls.startTime}교시)`;
      pill.addEventListener("click", (e) => {
        e.stopPropagation();
        openClassDetail(cls);
      });
      dayEventsContainer.appendChild(pill);
    });
  }

  // 2. Homeworks due on this date
  const dayHomeworks = state.homeworks.filter(hw => hw.dueDate === dateStr);
  dayHomeworks.forEach(hw => {
    const pill = document.createElement("div");
    pill.className = `event-pill pill-homework ${hw.completed ? 'completed' : ''}`;
    pill.innerHTML = `<span><i data-lucide="file-text" style="width:10px;height:10px;"></i>${hw.title}</span>`;
    
    pill.addEventListener("click", (e) => {
      e.stopPropagation();
      openEventDetail("homework", hw.id);
    });
    dayEventsContainer.appendChild(pill);
  });

  // 3. Exams on this date
  const dayExams = state.exams.filter(ex => ex.date === dateStr);
  dayExams.forEach(ex => {
    const pill = document.createElement("div");
    pill.className = "event-pill pill-exam";
    pill.innerHTML = `<span><i data-lucide="award" style="width:10px;height:10px;"></i>${ex.title}</span>`;
    
    pill.addEventListener("click", (e) => {
      e.stopPropagation();
      openEventDetail("exam", ex.id);
    });
    dayEventsContainer.appendChild(pill);
  });

  cell.appendChild(dayEventsContainer);

  // Day Cell click to show quick menu or details
  cell.addEventListener("click", () => {
    // Optional selection highlight
    document.querySelectorAll(".calendar-day").forEach(c => c.classList.remove("selected"));
    cell.classList.add("selected");
  });

  // Trigger lucide on newly created elements shortly
  setTimeout(() => lucide.createIcons(), 0);

  return cell;
}

function changeMonth(direction) {
  currentDate.setMonth(currentDate.getMonth() + direction);
  renderCalendarGrid();
}

// Convert Hex color to RGB string for transparent backgrounds
function hexToRgb(hex) {
  let c;
  if(/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)){
    c= hex.substring(1).split('');
    if(c.length== 3){
      c= [c[0], c[0], c[1], c[1], c[2], c[2]];
    }
    c= '0x' + c.join('');
    return [(c>>16)&255, (c>>8)&255, c&255].join(',');
  }
  return '164,31,53'; // Default fallback
}


// ----------------------------------------------------
// 12. SIDEBAR EVENTS LIST RENDERING
// ----------------------------------------------------
function renderSidebarEvents() {
  const container = document.getElementById("sidebar-events-list");
  if (!container) return;
  container.innerHTML = "";

  let allEvents = [];
  
  state.homeworks.forEach(hw => {
    allEvents.push({
      id: hw.id,
      type: "homework",
      title: hw.title,
      dueRaw: `${hw.dueDate}T${hw.dueTime}`,
      dueDate: hw.dueDate,
      dueTime: hw.dueTime,
      completed: hw.completed,
      meta: `${hw.className} | 마감: ${hw.dueDate} ${hw.dueTime}`
    });
  });

  state.exams.forEach(ex => {
    allEvents.push({
      id: ex.id,
      type: "exam",
      title: ex.title,
      dueRaw: `${ex.date}T${ex.time}`,
      dueDate: ex.date,
      dueTime: ex.time,
      completed: false,
      meta: `${ex.className} | 시험: ${ex.date} ${ex.time} (${ex.location})`
    });
  });

  // Sort by date ascending
  allEvents.sort((a,b) => new Date(a.dueRaw) - new Date(b.dueRaw));

  if (allEvents.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i data-lucide="plus-circle"></i>
        <p>등록된 일정이 없습니다. 일정을 추가하세요.</p>
      </div>`;
    lucide.createIcons();
    return;
  }

  allEvents.forEach(e => {
    const item = document.createElement("div");
    item.className = "agenda-item";
    if (e.completed) {
      item.style.opacity = "0.5";
      item.style.textDecoration = "line-through";
    }

    item.innerHTML = `
      <div class="agenda-left">
        <div class="agenda-title">${e.title}</div>
        <div class="agenda-sub">
          <span class="agenda-tag ${e.type === 'homework' ? 'tag-homework' : 'tag-exam'}">${e.type === 'homework' ? '과제' : '시험'}</span>
          <span>${e.meta}</span>
        </div>
      </div>
    `;

    item.addEventListener("click", () => {
      openEventDetail(e.type, e.id);
    });

    container.appendChild(item);
  });
  lucide.createIcons();
}


// ----------------------------------------------------
// 13. DETAIL EVENT MODAL CONTROLS (Requirements 6, etc.)
// ----------------------------------------------------

// 13A. Class details (for timetable clicks)
function openClassDetail(cls) {
  const modal = document.getElementById("modal-event-detail");
  const header = document.getElementById("detail-header-color");
  const badge = document.getElementById("detail-type-badge");
  const title = document.getElementById("detail-title");
  
  const colorHex = COLOR_PALETTES[cls.colorIndex]?.hex || "#A41F35";
  header.style.backgroundColor = colorHex;
  badge.textContent = "과목 정보";
  badge.style.backgroundColor = "rgba(0,0,0,0.3)";
  title.textContent = cls.name;

  document.getElementById("detail-subject").textContent = cls.name;
  
  // Show/Hide fields for subject
  document.getElementById("detail-row-time").style.display = "flex";
  document.getElementById("detail-time").textContent = `${cls.day}요일 ${cls.startTime}교시 (${cls.duration}시간 분량)`;

  document.getElementById("detail-row-location").style.display = "flex";
  document.getElementById("detail-location").textContent = cls.room || '강의실 미지정';

  document.getElementById("detail-row-priority").style.display = "none";
  document.getElementById("detail-row-file").style.display = "none";

  document.getElementById("detail-row-desc").style.display = "flex";
  document.getElementById("detail-desc").textContent = `담당 교수: ${cls.professor || '정보 없음'}`;

  // Hide complete button, keep delete button (delete class)
  document.getElementById("btn-complete-homework").style.display = "none";
  
  const deleteBtn = document.getElementById("btn-delete-event");
  deleteBtn.style.display = "inline-flex";
  deleteBtn.textContent = "과목 삭제";
  
  // Attach dataset info for execution
  modal.dataset.eventId = cls.id;
  modal.dataset.eventType = "class";

  openModal("modal-event-detail");
}

// 13B. Homework/Exam details
function openEventDetail(type, id) {
  const modal = document.getElementById("modal-event-detail");
  const header = document.getElementById("detail-header-color");
  const badge = document.getElementById("detail-type-badge");
  const title = document.getElementById("detail-title");
  
  const completeBtn = document.getElementById("btn-complete-homework");
  const deleteBtn = document.getElementById("btn-delete-event");

  deleteBtn.textContent = "일정 삭제";
  deleteBtn.style.display = "inline-flex";

  if (type === "homework") {
    const hw = state.homeworks.find(h => h.id === id);
    if (!hw) return;

    header.style.backgroundColor = "#3b82f6";
    badge.textContent = "과제";
    badge.style.backgroundColor = "rgba(59, 130, 246, 0.4)";
    title.textContent = hw.title;

    document.getElementById("detail-subject").textContent = hw.className;
    
    document.getElementById("detail-row-time").style.display = "flex";
    document.getElementById("detail-time").textContent = `${hw.dueDate} ${hw.dueTime} 마감`;

    document.getElementById("detail-row-location").style.display = "none";

    document.getElementById("detail-row-priority").style.display = "flex";
    let priorityText = "낮음 (보통 과제)";
    if (hw.priority === "medium") priorityText = "중간 (팀 프로젝트/퀴즈)";
    else if (hw.priority === "high") priorityText = "높음 (주요 평가 과제)";
    document.getElementById("detail-priority").textContent = priorityText;

    document.getElementById("detail-row-file").style.display = "flex";
    document.getElementById("detail-file").textContent = hw.fileName || '첨부파일 없음';

    document.getElementById("detail-row-desc").style.display = "flex";
    document.getElementById("detail-desc").textContent = hw.desc || '상세 내용 없음';

    // Show complete button
    completeBtn.style.display = "inline-flex";
    completeBtn.textContent = hw.completed ? "완료 해제" : "완료로 표시";
  } else if (type === "exam") {
    const exam = state.exams.find(e => e.id === id);
    if (!exam) return;

    header.style.backgroundColor = "#ef4444";
    badge.textContent = "시험";
    badge.style.backgroundColor = "rgba(239, 68, 68, 0.4)";
    title.textContent = exam.title;

    document.getElementById("detail-subject").textContent = exam.className;
    
    document.getElementById("detail-row-time").style.display = "flex";
    document.getElementById("detail-time").textContent = `${exam.date} ${exam.time} 시험 시작`;

    document.getElementById("detail-row-location").style.display = "flex";
    document.getElementById("detail-location").textContent = exam.location;

    document.getElementById("detail-row-priority").style.display = "none";
    document.getElementById("detail-row-file").style.display = "none";

    document.getElementById("detail-row-desc").style.display = "none";

    // Hide complete button for exams
    completeBtn.style.display = "none";
  }

  modal.dataset.eventId = id;
  modal.dataset.eventType = type;

  openModal("modal-event-detail");
}

// Complete action
function toggleHomeworkComplete(id) {
  const hw = state.homeworks.find(h => h.id === id);
  if (hw) {
    hw.completed = !hw.completed;
    saveStateToLocalStorage();
    renderDashboardStats();
    renderAgendaList();
    renderCalendarGrid();
    alert(hw.completed ? "과제를 완료 상태로 저장했습니다!" : "과제를 진행 중 상태로 되돌렸습니다.");
  }
}

// Delete action
function deleteEvent(type, id) {
  if (type === "class") {
    // Also delete any homeworks or exams linked to this class
    state.classes = state.classes.filter(c => c.id !== id);
    state.homeworks = state.homeworks.filter(h => h.classId !== id);
    state.exams = state.exams.filter(e => e.classId !== id);
    
    if (state.classes.length === 0) {
      state.timetableRegistered = false;
      // If no classes, we reset registrations to force wizard step flow
      state.homeworkRegistered = false;
      state.examRegistered = false;
    }
  } else if (type === "homework") {
    state.homeworks = state.homeworks.filter(h => h.id !== id);
    if (state.homeworks.length === 0) {
      state.homeworkRegistered = false;
    }
  } else if (type === "exam") {
    state.exams = state.exams.filter(e => e.id !== id);
    if (state.exams.length === 0) {
      state.examRegistered = false;
    }
  }

  saveStateToLocalStorage();
  renderSetupBanner();
  renderDashboardStats();
  renderAgendaList();
  renderTimetableGrid();
  renderCalendarGrid();
  updateSelectOptions();
  alert("삭제가 완료되었습니다.");
}
