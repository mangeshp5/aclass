const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./src/config/database');
require('dotenv').config();

const app = express();
connectDB();

// --- 1. Core Middlewares ---
// These should come first.
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// --- 2. Static File Serving ---
// This is the CRITICAL FIX. The 'static' middleware must come BEFORE all page-serving routes.
// It tells Express that any request for a file that exists in the 'public' folder
// (like /css/style.css or /js/my-tests.js) should be served directly.
app.use(express.static(path.join(__dirname, 'public')));

// In server.js, after app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- 3. API Routes ---
// Defining API routes after static files is also a good practice.
app.use('/api/auth', require('./src/routes/auth.routes'));
app.use('/api/student-dashboard', require('./src/routes/studentDashboard.routes'));
// ... all your other API routes ...
app.use('/api/dashboard', require('./src/routes/dashboard.routes'));
app.use('/api/students', require('./src/routes/student.routes'));
app.use('/api/fees', require('./src/routes/fee.routes'));
app.use('/api/batches', require('./src/routes/batch.routes'));
app.use('/api/teachers', require('./src/routes/teacher.routes'));
app.use('/api/reports', require('./src/routes/report.routes'));
app.use('/api/attendance', require('./src/routes/attendance.routes'));
app.use('/api/exams', require('./src/routes/exam.routes'));
app.use('/api/results', require('./src/routes/result.routes'));
app.use('/api/online-tests', require('./src/routes/onlineTest.routes'));
// In server.js, add this with your other API routes
app.use('/api/messages', require('./src/routes/message.routes'));
// In server.js, add this with your other API routes
app.use('/api/payments', require('./src/routes/payment.routes'));
// --- 4. Page Serving Routes (Catch-all) ---
// This should be the LAST set of routes. It handles requests that weren't for an API endpoint or a static file.
// In server.js
app.use('/api/study-materials', require('./src/routes/studyMaterial.routes'));
// The root URL serves the login page.
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// This route handles all other top-level page requests.
app.get('/:page', (req, res) => {
    const pageName = req.params.page.replace('.html', '');
    
    // Whitelist of all valid pages to serve
 const allowedPages = [
    'index',
    'signup',
    'dashboard',
    'student-dashboard',
    'students',
    'batches',
    'teachers',
    'fees',
    'attendance',
    'exams',
    'reports',
    'online-tests-admin',
    'my-tests',
    'test-results',
    'upi-settings',
    'payment-verifications',
    'my-profile',
    'timetable',
    'upload-material',
    'upi-settings',
    'pay-fees'// <-- Add this line
];
    if (allowedPages.includes(pageName)) {
        res.sendFile(path.join(__dirname, 'public', `${pageName}.html`));
    } else {
        // If the page is not found, you can send a 404 HTML file or redirect.
        // For simplicity, we can redirect to the login page.
        res.status(404).redirect('/');
    }
});


// --- Server Initialization ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`EduManage Pro server running on http://localhost:${PORT}`);
});