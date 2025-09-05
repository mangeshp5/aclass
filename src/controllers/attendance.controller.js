const Attendance = require('../models/attendance.model');
const Student = require('../models/student.model');

// Controller to get all students for a specific batch
exports.getStudentsForAttendance = async (req, res) => {
    try {
        const { batchId } = req.query;
        if (!batchId) {
            return res.status(400).json({ message: 'Batch ID is required.' });
        }
        const students = await Student.find({ batch: batchId, status: 'active' }).select('name studentId');
        res.json(students);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Controller to save or update an attendance record
exports.saveAttendance = async (req, res) => {
    try {
        const { date, batch, presentStudents, absentStudents } = req.body;
        const attendanceDate = new Date(date);
        attendanceDate.setHours(0, 0, 0, 0);

        const updatedAttendance = await Attendance.findOneAndUpdate(
            { date: attendanceDate, batch: batch },
            { presentStudents, absentStudents },
            { new: true, upsert: true, setDefaultsOnInsert: true }
        );

        res.status(201).json({ message: 'Attendance saved successfully!', data: updatedAttendance });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};

// ================== NEW FUNCTION ==================
// Controller to get an attendance report for a specific date and batch
exports.getAttendanceReport = async (req, res) => {
    try {
        const { date, batchId } = req.query;
        if (!date || !batchId) {
            return res.status(400).json({ message: 'Date and Batch ID are required.' });
        }

        const reportDate = new Date(date);
        reportDate.setHours(0, 0, 0, 0);

        const attendanceRecord = await Attendance.findOne({
            date: reportDate,
            batch: batchId
        })
        .populate('presentStudents', 'name studentId') // Get full name and ID for present students
        .populate('absentStudents', 'name studentId'); // Get full name and ID for absent students

        if (!attendanceRecord) {
            return res.status(404).json({ message: 'No attendance record found for this date and batch.' });
        }

        res.json(attendanceRecord);

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};