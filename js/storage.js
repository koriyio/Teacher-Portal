/**
 * Teacher Portal - Storage Layer
 * Uses LocalStorage to persist data for simple serverless execution.
 */

class Storage {
    constructor() {
        this.STORAGE_KEY = 'teacherPortalDB';
        this.initDB();
    }

    initDB() {
        // Create initial structure if nothing exists
        if (!localStorage.getItem(this.STORAGE_KEY)) {
            const initialData = {
                courses: [],
                students: [],
                reports: []
            };
            this.saveDB(initialData);
        }
    }

    getDB() {
        return JSON.parse(localStorage.getItem(this.STORAGE_KEY));
    }

    saveDB(data) {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    }

    // --- COURSES ---
    getCourses() {
        return this.getDB().courses;
    }

    addCourse(name, year) {
        const db = this.getDB();
        const id = Date.now(); // Simple unique ID generator
        const now = new Date().toISOString();
        const newCourse = { id, name, year, createdAt: now, updatedAt: now };
        db.courses.push(newCourse);
        this.saveDB(db);
        return newCourse;
    }

    getCourse(id) {
        return this.getDB().courses.find(c => c.id === id);
    }

    // --- STUDENTS ---
    getStudentsByCourse(courseId) {
        return this.getDB().students.filter(s => s.courseId === courseId);
    }

    addStudent(courseId, firstName, lastName, gender, birthdate, parentPhone, parentEmail, neeType, neeObs) {
        const db = this.getDB();
        const id = Date.now();
        const now = new Date().toISOString();
        const newStudent = { 
            id, courseId, firstName, lastName, gender, birthdate, 
            parentPhone, parentEmail, neeType, neeObs,
            createdAt: now, updatedAt: now 
        };
        db.students.push(newStudent);
        this.saveDB(db);
        return newStudent;
    }

    updateStudent(studentId, updatedData) {
        const db = this.getDB();
        const idx = db.students.findIndex(s => s.id === studentId);
        if (idx !== -1) {
            db.students[idx] = { ...db.students[idx], ...updatedData, updatedAt: new Date().toISOString() };
            this.saveDB(db);
            return db.students[idx];
        }
        return null;
    }

    getStudent(studentId) {
        return this.getDB().students.find(s => s.id === studentId);
    }


    // --- REPORTS ---
    getReportsByStudent(studentId) {
        return this.getDB().reports.filter(r => r.studentId === studentId)
            .sort((a, b) => new Date(b.date) - new Date(a.date)); // Newest first
    }

    addReport(studentId, content, fileName, fileData) {
        const db = this.getDB();
        const id = Date.now();
        const now = new Date().toISOString();
        const newReport = { id, studentId, date: now, content, createdAt: now, updatedAt: now };
        if (fileName && fileData) {
            newReport.fileName = fileName;
            newReport.fileData = fileData; // Base64 encoded
        }
        db.reports.push(newReport);
        this.saveDB(db);
        return newReport;
    }

    deleteReport(reportId) {
        const db = this.getDB();
        db.reports = db.reports.filter(r => r.id !== reportId);
        this.saveDB(db);
    }

    // --- BACKUP & RESTORE ---
    exportDB() {
        const db = this.getDB();
        const exportData = {
            version: 1,
            exportDate: new Date().toISOString(),
            appName: 'Profe Mely',
            ...db
        };
        return JSON.stringify(exportData, null, 2);
    }

    importDB(jsonString) {
        try {
            const parsed = JSON.parse(jsonString);
            // Validate basic structure
            if (!parsed.courses || !parsed.students || !parsed.reports) {
                throw new Error('El archivo no tiene el formato correcto.');
            }
            const dbData = {
                courses: parsed.courses,
                students: parsed.students,
                reports: parsed.reports
            };
            this.saveDB(dbData);
            return { success: true, message: `Datos restaurados: ${dbData.courses.length} cursos, ${dbData.students.length} alumnos, ${dbData.reports.length} informes.` };
        } catch (err) {
            return { success: false, message: err.message };
        }
    }
}

// Global instance
window.db = new Storage();
