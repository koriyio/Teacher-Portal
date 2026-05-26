/**
 * Teacher Portal - Application Controller
 * Handles UI interactions and DOM updates.
 */

// UI Elements
const ui = {
    courseListNav: document.getElementById('course-list-nav'),
    btnNewCourse: document.getElementById('btn-new-course'),
    modalCourse: document.getElementById('modal-course'),
    formCourse: document.getElementById('form-course'),
    
    viewDashboard: document.getElementById('view-dashboard'),
    viewCourse: document.getElementById('view-course'),
    
    currentCourseName: document.getElementById('current-course-name'),
    currentCourseStats: document.getElementById('current-course-stats'),
    btnAddStudent: document.getElementById('btn-add-student'),
    studentsTbody: document.getElementById('students-tbody'),
    
    modalStudent: document.getElementById('modal-student'),
    formStudent: document.getElementById('form-student'),
    
    // Phase 3: Student Profile & Reports
    viewStudent: document.getElementById('view-student'),
    btnBackCourse: document.getElementById('btn-back-course'),
    btnNewReport: document.getElementById('btn-new-report'),
    
    modalReport: document.getElementById('modal-report'),
    formReport: document.getElementById('form-report'),
    reportContent: document.getElementById('report-content'),
    reportsTimeline: document.getElementById('reports-timeline'),

    // Phase 4: Edit Student
    btnEditStudent: document.getElementById('btn-edit-student')
};

const REQUIRED_REPORTS = 5;

// State
let currentCourseId = null;
let currentStudentId = null;
let editingStudentId = null;
let pendingFile = null; // Phase 5: Attached Word file

// --- INITIALIZATION ---
function init() {
    renderCourseList();
    renderDashboard();
    setupEventListeners();
    checkPendingReports(); // Phase 7: Show missing reports alert
}

// --- PHASE 7: PENDING REPORTS NOTIFICATION ---
function checkPendingReports() {
    const modal = document.getElementById('modal-notifications');
    const list  = document.getElementById('notifications-list');
    if (!modal || !list) return;

    const courses  = window.db.getCourses();
    const missing  = [];

    courses.forEach(course => {
        const students = window.db.getStudentsByCourse(course.id);
        students.forEach(student => {
            const count = window.db.getReportsByStudent(student.id).length;
            if (count < REQUIRED_REPORTS) {
                missing.push({
                    course: course.name,
                    name: `${student.firstName} ${student.lastName}`,
                    count,
                    studentId: student.id
                });
            }
        });
    });

    if (missing.length === 0) return; // Everyone is up to date ✅

    list.innerHTML = '';
    missing.forEach(item => {
        const remaining = REQUIRED_REPORTS - item.count;
        const plural    = remaining === 1 ? 'informe' : 'informes';

        const card = document.createElement('div');
        card.style.cssText = 'background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:0.75rem 1rem; display:flex; align-items:center; gap:0.8rem; cursor:pointer; transition:background 0.15s;';
        card.innerHTML = `
            <div style="width:38px; height:38px; background:#f59e0b; color:white; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:700; flex-shrink:0;">${item.count}/${REQUIRED_REPORTS}</div>
            <div style="flex:1;">
                <strong style="display:block; font-size:0.9rem;">${item.name}</strong>
                <small style="color:#92400e;">Curso: ${item.course} — Faltan <strong>${remaining} ${plural}</strong></small>
            </div>
            <i class="ph ph-arrow-right" style="color:#b45309;"></i>
        `;
        card.onmouseenter = () => card.style.background = '#fef3c7';
        card.onmouseleave = () => card.style.background = '#fffbeb';
        card.onclick = () => {
            modal.classList.add('hidden');
            openStudentProfile(item.studentId);
        };
        list.appendChild(card);
    });

    modal.classList.remove('hidden');

    // Close buttons
    const closeModal = () => modal.classList.add('hidden');
    document.getElementById('btn-close-notifications').onclick    = closeModal;
    document.getElementById('btn-close-notifications-ok').onclick = closeModal;
}

// --- TOAST NOTIFICATION HELPER ---
function showToast(message, isError = false) {
    let toast = document.getElementById('app-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'app-toast';
        toast.style.cssText = 'position:fixed; bottom:1.5rem; right:1.5rem; padding:0.75rem 1.2rem; border-radius:8px; font-size:0.9rem; font-weight:500; z-index:9999; box-shadow:0 4px 16px rgba(0,0,0,0.15); transition:opacity 0.3s; opacity:0; pointer-events:none; max-width:320px;';
        document.body.appendChild(toast);
    }
    toast.innerText = message;
    toast.style.background = isError ? '#fef2f2' : '#f0fdf4';
    toast.style.color       = isError ? '#dc2626'  : '#15803d';
    toast.style.border      = isError ? '1px solid #fecaca' : '1px solid #bbf7d0';
    toast.style.opacity = '1';
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => { toast.style.opacity = '0'; }, 3500);
}

// --- RENDER FUNCTIONS ---
function renderDashboard() {
    const courses = window.db.getCourses();
    const allStudents = [];
    const allReports = [];
    
    courses.forEach(c => {
        const students = window.db.getStudentsByCourse(c.id);
        allStudents.push(...students);
    });
    
    allStudents.forEach(s => {
        const reports = window.db.getReportsByStudent(s.id);
        allReports.push(...reports);
    });

    // Update Stats
    document.getElementById('stat-total-students').innerText = allStudents.length;
    document.getElementById('stat-total-courses').innerText = courses.length;
    document.getElementById('stat-total-reports').innerText = allReports.length;
    
    const pendingCount = allStudents.filter(s => window.db.getReportsByStudent(s.id).length < REQUIRED_REPORTS).length;
    document.getElementById('stat-pending-reports').innerText = pendingCount;

    // Toggle Empty State
    const dashboardEmpty = document.getElementById('dashboard-empty');
    if (courses.length === 0) {
        dashboardEmpty.style.display = 'block';
        document.getElementById('dashboard-recent').style.display = 'none';
        document.querySelector('.stats-grid').style.display = 'none';
    } else {
        dashboardEmpty.style.display = 'none';
        document.getElementById('dashboard-recent').style.display = 'block';
        document.querySelector('.stats-grid').style.display = 'grid';
        renderRecentActivity(allStudents);
    }
}

function renderRecentActivity(allStudents) {
    const tbody = document.getElementById('recent-activity-tbody');
    tbody.innerHTML = '';
    
    // Sort all reports across all students by date
    const allReportsWithNames = [];
    allStudents.forEach(s => {
        const reports = window.db.getReportsByStudent(s.id);
        reports.forEach(r => {
            allReportsWithNames.push({ ...r, studentName: `${s.firstName} ${s.lastName}`, courseId: s.courseId, studentId: s.id });
        });
    });
    
    allReportsWithNames.sort((a, b) => new Date(b.date) - new Date(a.date));
    const recent = allReportsWithNames.slice(0, 5); // Just top 5

    if (recent.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding: 2.5rem; color: var(--text-light);">No hay actividad reciente.</td></tr>';
        return;
    }

    recent.forEach(r => {
        const course = window.db.getCourse(r.courseId);
        const tr = document.createElement('tr');
        tr.style.cursor = 'pointer';
        tr.onclick = () => openStudentProfile(r.studentId);
        tr.innerHTML = `
            <td><strong>${r.studentName}</strong></td>
            <td>${course ? course.name : '-'}</td>
            <td><small>${new Date(r.date).toLocaleDateString()}</small></td>
            <td><span class="badge badge-default">Actualizado</span></td>
        `;
        tbody.appendChild(tr);
    });
}

function renderCourseList() {
    const courses = window.db.getCourses();
    ui.courseListNav.innerHTML = '';
    
    courses.forEach(course => {
        const li = document.createElement('li');
        li.className = 'course-item';
        if (course.id === currentCourseId) li.classList.add('active');
        
        li.innerHTML = `<i class="ph ph-briefcase"></i> ${course.name}`;
        li.onclick = () => openCourseView(course.id);
        
        ui.courseListNav.appendChild(li);
    });

    if (courses.length > 0 && !currentCourseId) {
        // Option: Auto-open first course. For now, we stay on dashboard.
    }
}

function renderStudentList() {
    if (!currentCourseId) return;
    
    const students = window.db.getStudentsByCourse(currentCourseId);
    ui.studentsTbody.innerHTML = '';
    
    if (students.length === 0) {
        ui.studentsTbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding: 4rem; color: var(--text-light);">No hay alumnos registrados en este curso aún.</td></tr>`;
    } else {
        students.forEach(student => {
            const lastReport = window.db.getReportsByStudent(student.id)[0];
            const lastReportDate = lastReport ? new Date(lastReport.date).toLocaleDateString() : 'Sin informes aún';
            
            // NEE Badge logic
            let neeBadgeHtml = '';
            if (student.neeType) {
                const isPerma = ['DI-Leve','DI-Moderada','DI-Grave','TEA','TB','Sordera','Ceguera','TMF','Sordoceguera','Multiple'].includes(student.neeType);
                neeBadgeHtml = `<span class="badge ${isPerma ? 'badge-neep' : 'badge-neet'}" style="margin-left:8px; font-size:0.65rem;">${student.neeType}</span>`;
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <div style="display:flex; align-items:center; gap:0.75rem;">
                        <div style="width:32px; height:32px; background:var(--primary-light); color:white; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:0.8rem; font-weight:700;">${student.firstName[0]}${student.lastName[0]}</div>
                        <strong>${student.firstName}</strong> ${neeBadgeHtml}
                    </div>
                </td>
                <td>${student.lastName}</td>
                <td><span style="color:var(--text-light); font-size:0.85rem">${lastReportDate}</span></td>
                <td>
                    <button class="btn-secondary" onclick="openStudentProfile(${student.id})" style="padding: 0.4rem 0.8rem; font-size:0.8rem">
                        <i class="ph ph-user-focus"></i> Detalles
                    </button>
                </td>
            `;
            ui.studentsTbody.appendChild(tr);
        });
    }
    
    ui.currentCourseStats.innerText = `${students.length} Alumnos registrados`;
}

// --- NAVIGATION & ACTIONS ---
function openCourseView(courseId) {
    currentCourseId = courseId;
    const course = window.db.getCourse(courseId);
    
    if (!course) return;

    // Update UI
    ui.viewDashboard.classList.remove('active');
    ui.viewCourse.classList.add('active');
    ui.viewStudent.classList.remove('active');
    
    document.getElementById('page-title').innerText = `Curso: ${course.name}`;
    ui.currentCourseName.innerText = `${course.name} (${course.year})`;
    
    renderCourseList(); // Update active state on sidebar
    renderStudentList();
}

function openStudentProfile(studentId) {
    currentStudentId = studentId;
    const student = window.db.getStudent(studentId);
    if (!student) return;

    // Switch views
    ui.viewDashboard.classList.remove('active');
    ui.viewCourse.classList.remove('active');
    ui.viewStudent.classList.add('active');
    
    document.getElementById('page-title').innerText = `Perfil de Alumno`;

    // Populate data
    document.getElementById('student-profile-name').innerText = `${student.firstName} ${student.lastName}`;
    const course = window.db.getCourse(student.courseId);
    document.getElementById('student-profile-course').innerText = course ? course.name : '';
    
    document.getElementById('student-avatar-initials').innerText = student.firstName.charAt(0) + student.lastName.charAt(0);
    document.getElementById('student-card-name').innerText = `${student.firstName} ${student.lastName}`;

    document.getElementById('student-data-gender').innerText = student.gender === 'M' ? 'Masculino' : (student.gender === 'F' ? 'Femenino' : 'No especificado');
    
    // Format Date
    let dobFormatted = 'No especificada';
    if (student.birthdate) {
        const d = new Date(student.birthdate);
        // Ajuste de zona horaria simple
        dobFormatted = new Date(d.getTime() + Math.abs(d.getTimezoneOffset() * 60000)).toLocaleDateString();
    }
    
    document.getElementById('student-data-dob').innerText = dobFormatted;
    document.getElementById('student-data-phone').innerText = student.parentPhone || 'No registrado';
    document.getElementById('student-data-email').innerText = student.parentEmail || 'No registrado';

    // --- NEE Decreto 170 ---
    const neeBadge = document.getElementById('student-data-nee-badge');
    const neeLabel = document.getElementById('student-data-nee-label');
    const neeObs   = document.getElementById('student-data-nee-obs');

    const permanentes = ['DI-Leve','DI-Moderada','DI-Grave','TEA','TB','Sordera','Ceguera','TMF','Sordoceguera','Multiple'];
    if (student.neeType) {
        const isPerma = permanentes.includes(student.neeType);
        neeBadge.style.display = 'block';
        neeBadge.innerHTML = `<span class="badge ${isPerma ? 'badge-neep' : 'badge-neet'}" style="padding: 0.4rem 1rem; font-size: 0.85rem;">
            <i class="ph ph-certificate"></i> ${isPerma ? 'NEEP · ' : 'NEET · '}${student.neeType}
        </span>`;
        neeLabel.innerText = '';
    } else {
        neeBadge.style.display = 'none';
        neeLabel.innerText = 'Sin diagnóstico registrado';
    }
    neeObs.innerText = student.neeObs || '';

    renderReportsList();
}

function renderReportsList() {
    if (!currentStudentId) return;
    const reports = window.db.getReportsByStudent(currentStudentId);
    ui.reportsTimeline.innerHTML = '';

    if (reports.length === 0) {
        ui.reportsTimeline.innerHTML = `<div style="padding:1.5rem; background:white; border-radius:8px; color:var(--text-light); border:1px dashed var(--border);">No hay informes registrados todavía.</div>`;
    } else {
        reports.forEach(report => {
            const dateObj = new Date(report.date);
            const date = dateObj.toLocaleDateString('es-ES', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
            
            const div = document.createElement('div');
            div.className = 'report-card';
            div.style.borderLeft = '4px solid var(--primary)';
            
            // Build file attachment section
            let attachmentHtml = '';
            if (report.fileName && report.fileData) {
                attachmentHtml = `
                    <div style="margin-top:1.25rem; padding:0.75rem 1rem; background: #f8fafc; border:1px solid var(--border); border-radius:10px; display:flex; align-items:center; gap:0.75rem;">
                        <i class="ph ph-file-doc" style="color:var(--primary); font-size:1.5rem; flex-shrink:0;"></i>
                        <span style="font-size:0.9rem; color:var(--text-medium); flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${report.fileName}</span>
                        <a href="${report.fileData}" download="${report.fileName}" class="btn-secondary" style="padding:0.4rem 1rem; font-size:0.8rem; text-decoration:none; white-space:nowrap;">
                            <i class="ph ph-download-simple"></i>
                        </a>
                    </div>
                `;
            }

            div.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
                    <small style="color:var(--text-light); display:flex; align-items:center; gap:0.4rem;">
                        <i class="ph ph-calendar-blank"></i> ${date}
                    </small>
                    <button onclick="deleteReport(${report.id})" class="btn-text" style="color:var(--danger); padding:0; font-size:0.85rem;">
                        <i class="ph ph-trash"></i>
                    </button>
                </div>
                ${report.content ? `<p style="white-space: pre-wrap; margin:0; line-height:1.6; color:var(--text-medium);">${report.content}</p>` : ''}
                ${attachmentHtml}
            `;
            ui.reportsTimeline.appendChild(div);
        });
    }
}

// Called from inline onclick on report cards
function deleteReport(reportId) {
    if (!confirm('¿Seguro que quieres eliminar este informe? Esta acción no se puede deshacer.')) return;
    window.db.deleteReport(reportId);
    renderReportsList(); // Refresh the list
    showToast('🗑️ Informe eliminado.');
}

// --- EVENT LISTENERS ---
function setupEventListeners() {
    // --- BACKUP: Export ---
    const btnExport = document.getElementById('btn-export-db');
    if (btnExport) {
        btnExport.onclick = () => {
            const json = window.db.exportDB();
            const blob = new Blob([json], { type: 'application/json' });
            const url  = URL.createObjectURL(blob);
            const a    = document.createElement('a');
            const now  = new Date();
            const stamp = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
            a.href     = url;
            a.download = `ProfeM ely-backup-${stamp}.json`;
            a.click();
            URL.revokeObjectURL(url);
            showToast('✅ Respaldo guardado correctamente.');
        };
    }

    // --- BACKUP: Import / Restore ---
    const inputImport = document.getElementById('input-import-db');
    if (inputImport) {
        inputImport.addEventListener('change', () => {
            const file = inputImport.files[0];
            if (!file) return;
            if (!confirm(`¿Segura que quieres restaurar la base de datos desde "${file.name}"?\n\nEsto REEMPLAZARÁ todos los datos actuales.`)) {
                inputImport.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onload = (e) => {
                const result = window.db.importDB(e.target.result);
                if (result.success) {
                    showToast(`✅ ${result.message}`);
                    renderCourseList();
                    checkPendingReports();
                } else {
                    showToast(`❌ Error: ${result.message}`, true);
                }
                inputImport.value = '';
            };
            reader.readAsText(file);
        });
    }

    // Modal Toggles: Course
    ui.btnNewCourse.onclick = () => {
        ui.formCourse.reset();
        ui.modalCourse.classList.remove('hidden');
    };
    
    ui.btnAddStudent.onclick = () => {
        editingStudentId = null;
        const titleEl = document.getElementById('modal-student-title');
        if(titleEl) titleEl.innerText = "Registrar Alumno";
        ui.formStudent.reset();
        ui.modalStudent.classList.remove('hidden');
    };

    // Edit button is in the view, so attach via event delegation in case it's not yet in DOM
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('#btn-edit-student');
        if (!btn) return;
        if (!currentStudentId) return;
        const student = window.db.getStudent(currentStudentId);
        if (!student) return;

        editingStudentId = currentStudentId;
        const titleEl = document.getElementById('modal-student-title');
        if (titleEl) titleEl.innerText = 'Editar Alumno';

        // Populate form with current data
        document.getElementById('student-firstname').value = student.firstName || '';
        document.getElementById('student-lastname').value = student.lastName || '';
        document.getElementById('student-gender').value = student.gender || '';
        document.getElementById('student-birthdate').value = student.birthdate || '';
        document.getElementById('student-parent-phone').value = student.parentPhone || '';
        document.getElementById('student-parent-email').value = student.parentEmail || '';

        ui.modalStudent.classList.remove('hidden');
    });

    ui.btnNewReport.onclick = () => {
        ui.formReport.reset();
        // Reset file state
        pendingFile = null;
        const fileInfo = document.getElementById('file-selected-info');
        if (fileInfo) fileInfo.style.display = 'none';
        const dropZone = document.getElementById('file-drop-zone');
        if (dropZone) dropZone.style.borderColor = '';
        ui.modalReport.classList.remove('hidden');
    };

    // --- File Attachment Logic ---
    const fileInput = document.getElementById('report-file');
    const dropZone = document.getElementById('file-drop-zone');
    
    const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

    function handleFileSelected(file) {
        if (!file) return;
        if (!file.name.match(/\.(doc|docx)$/i)) {
            alert('Por favor selecciona un archivo Word (.doc o .docx)');
            return;
        }
        if (file.size > MAX_FILE_SIZE) {
            alert('El archivo es demasiado grande. El límite es 2 MB.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            pendingFile = { name: file.name, data: e.target.result }; // data is a base64 URL
            const nameEl = document.getElementById('file-selected-name');
            const infoEl = document.getElementById('file-selected-info');
            if (nameEl) nameEl.innerText = file.name;
            if (infoEl) infoEl.style.display = 'flex';
            if (dropZone) dropZone.style.borderColor = '#16a34a';
        };
        reader.readAsDataURL(file);
    }

    if (dropZone) {
        dropZone.onclick = () => fileInput && fileInput.click();

        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.style.borderColor = 'var(--primary)';
            dropZone.style.background = '#f0f7ff';
        });
        dropZone.addEventListener('dragleave', () => {
            dropZone.style.borderColor = '';
            dropZone.style.background = '';
        });
        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.style.background = '';
            const file = e.dataTransfer.files[0];
            handleFileSelected(file);
        });
    }

    if (fileInput) {
        fileInput.addEventListener('change', () => {
            handleFileSelected(fileInput.files[0]);
        });
    }

    document.addEventListener('click', (e) => {
        if (e.target.closest('#btn-remove-file')) {
            pendingFile = null;
            const infoEl = document.getElementById('file-selected-info');
            if (infoEl) infoEl.style.display = 'none';
            if (dropZone) dropZone.style.borderColor = '';
            if (fileInput) fileInput.value = '';
        }
    });

    // --- Form: Report Submit ---
    ui.formReport.onsubmit = (e) => {
        e.preventDefault();
        if (!currentStudentId) return;

        const content = ui.reportContent.value.trim();
        if (!content && !pendingFile) {
            alert('Por favor escribe algo en el informe o adjunta un archivo Word.');
            return;
        }

        const fileName = pendingFile ? pendingFile.name : null;
        const fileData = pendingFile ? pendingFile.data : null;
        window.db.addReport(currentStudentId, content, fileName, fileData);
        
        pendingFile = null;
        ui.modalReport.classList.add('hidden');
        renderReportsList();
    };

    ui.btnBackCourse.onclick = () => {
        ui.viewStudent.classList.remove('active');
        ui.viewCourse.classList.add('active');
        renderStudentList(); // Refresh to update last report column
    };

    // Global Modal Closing
    document.querySelectorAll('.btn-close, .btn-cancel').forEach(btn => {
        btn.onclick = (e) => {
            e.preventDefault();
            btn.closest('.modal').classList.add('hidden');
        };
    });

    // Form Submits
    ui.formCourse.onsubmit = (e) => {
        e.preventDefault();
        const name = document.getElementById('course-name').value;
        const year = document.getElementById('course-year').value;
        
        const newCourse = window.db.addCourse(name, parseInt(year));
        ui.modalCourse.classList.add('hidden');
        
        renderCourseList();
        openCourseView(newCourse.id);
    };

    ui.formStudent.onsubmit = (e) => {
        e.preventDefault();

        const fName   = document.getElementById('student-firstname').value;
        const lName   = document.getElementById('student-lastname').value;
        const gender  = document.getElementById('student-gender').value;
        const dob     = document.getElementById('student-birthdate').value;
        const phone   = document.getElementById('student-parent-phone').value;
        const email   = document.getElementById('student-parent-email').value;
        const neeType = document.getElementById('student-nee-type').value;
        const neeObs  = document.getElementById('student-nee-obs').value;
        
        if (editingStudentId) {
            window.db.updateStudent(editingStudentId, {
                firstName: fName,
                lastName: lName,
                gender: gender,
                birthdate: dob,
                parentPhone: phone,
                parentEmail: email,
                neeType: neeType,
                neeObs: neeObs
            });
            ui.modalStudent.classList.add('hidden');
            
            // Refresh views
            renderStudentList();
            openStudentProfile(editingStudentId); // Re-render profile data
        } else {
            if (!currentCourseId) return;
            window.db.addStudent(currentCourseId, fName, lName, gender, dob, phone, email, neeType, neeObs);
            ui.modalStudent.classList.add('hidden');
            renderStudentList();
        }
    };

}

// Boot: called after successful login (see inline script in index.html)
// init() is called by the login handler.
