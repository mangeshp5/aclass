const Result = require('../models/result.model');
const Student = require('../models/student.model');
const Exam = require('../models/exam.model');

// Get all students for a batch, and their existing marks for a specific exam
exports.getStudentsAndResultsForExam = async (req, res) => {
    try {
        const { examId } = req.query;
        if (!examId) return res.status(400).json({ message: 'Exam ID is required.' });

        const exam = await Exam.findById(examId);
        if (!exam) return res.status(404).json({ message: 'Exam not found.' });

        // 1. Get all active students from the exam's batch
        const students = await Student.find({ batch: exam.batch, status: 'active' }).select('name studentId');

        // 2. Get all existing results for this exam
        const results = await Result.find({ exam: examId });

        // 3. Create a map of studentId -> marks for easy lookup
        const resultsMap = new Map();
        results.forEach(result => {
            resultsMap.set(result.student.toString(), result.marksObtained);
        });

        // 4. Combine the student list with their marks
        const combinedData = students.map(student => ({
            _id: student._id,
            name: student.name,
            studentId: student.studentId,
            marksObtained: resultsMap.get(student._id.toString()) || '' // Default to empty string if no mark is entered
        }));

        res.json({ exam, studentsWithResults: combinedData });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};


// Save results for multiple students at once
exports.saveResults = async (req, res) => {
    try {
        const { examId, batchId, results } = req.body; // results is an array: [{ studentId, marksObtained }]

        if (!examId || !results || !Array.isArray(results)) {
            return res.status(400).json({ message: 'Invalid data format.' });
        }

        const operations = results.map(result => ({
            updateOne: {
                filter: { exam: examId, student: result.studentId },
                update: {
                    $set: {
                        marksObtained: result.marksObtained,
                        batch: batchId // Ensure batch is set
                    }
                },
                upsert: true // Creates a new document if one doesn't exist
            }
        }));

        await Result.bulkWrite(operations);

        res.status(200).json({ message: 'Results saved successfully!' });

    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};