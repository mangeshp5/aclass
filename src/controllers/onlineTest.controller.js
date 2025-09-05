const Question = require('../models/question.model');
const OnlineTest = require('../models/onlineTest.model');
const TestSubmission = require('../models/testSubmission.model');
const { protect, restrictTo } = require('../middleware/auth.middleware');

// --- Question Bank Management (Admin) ---
exports.addMultipleQuestions = async (req, res) => {
    try {
        const questionsData = req.body.questions;
        if (!questionsData || !Array.isArray(questionsData) || questionsData.length === 0) {
            return res.status(400).json({ message: 'Questions data must be a non-empty array.' });
        }
        const createdQuestions = await Question.insertMany(questionsData);
        res.status(201).json({ 
            message: `${createdQuestions.length} questions added successfully!`,
            data: createdQuestions 
        });
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};

exports.getQuestionsBySubject = async (req, res) => {
    try {
        const questions = await Question.find({ subject: req.query.subject });
        res.json(questions);
    } catch (err) { res.status(500).json({ message: err.message }); }
};

// --- Online Test Management (Admin) ---
exports.createOnlineTest = async (req, res) => {
    try {
        const test = new OnlineTest(req.body);
        await test.save();
        res.status(201).json(test);
    } catch (err) { res.status(400).json({ message: err.message }); }
};

exports.getOnlineTests = async (req, res) => {
    try {
        const tests = await OnlineTest.find().populate('batch', 'name').sort({ scheduledFor: -1 });
        res.json(tests);
    } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getResultsForTest = async (req, res) => {
    try {
        const { testId } = req.params;
        const submissions = await TestSubmission.find({ test: testId })
            .sort({ score: -1 })
            .populate('student', 'name studentId')
            .populate('test', 'title totalMarks');
        res.status(200).json(submissions);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch test results.' });
    }
};

// --- Student Test Taking ---
/**
 * Controller for a student to start a test.
 * Contains strict checks for timing and single-attempt restrictions.
 */
exports.getTestForStudent = async (req, res) => {
    try {
        const { testId } = req.params;
        const studentId = req.user.profileId;

        const [test, submission] = await Promise.all([
            OnlineTest.findById(testId).populate('questions', '-correctOptionIndex'),
            TestSubmission.findOne({ test: testId, student: studentId })
        ]);

        if (!test || !test.isActive) {
            return res.status(404).json({ message: 'This test is not available or has been disabled.' });
        }

        // DEFINITIVE FIX: Block access if the test status is 'completed'.
        if (submission && submission.status === 'completed') {
            return res.status(403).json({ message: 'You have already completed this test. You cannot take it again.' });
        }

        const now = new Date();
        const scheduledTime = new Date(test.scheduledFor);
        if (now < scheduledTime) {
            return res.status(403).json({ message: `This test is scheduled for ${scheduledTime.toLocaleString()}. You cannot start yet.` });
        }

        // If no submission exists, create one to mark the test as 'in_progress'
        if (!submission) {
            await TestSubmission.create({
                test: testId,
                student: studentId,
                startedAt: new Date(),
                status: 'in_progress'
            });
        }
        
        res.status(200).json(test);

    } catch (err) {
        console.error("GET TEST FOR STUDENT ERROR:", err);
        res.status(500).json({ message: 'A server error occurred while trying to load the test.' });
    }
};

exports.submitTest = async (req, res) => {
    try {
        const { testId } = req.params;
        const studentId = req.user.profileId;
        const { answers } = req.body;
        const test = await OnlineTest.findById(testId).populate('questions');
        if (!test) return res.status(404).json({ message: 'Test not found.' });

        let score = 0;
        const answerMap = new Map(answers.map(ans => [ans.question, ans.selectedOptionIndex]));
        test.questions.forEach(question => {
            const selectedAnswer = answerMap.get(question._id.toString());
            if (selectedAnswer !== undefined && selectedAnswer === question.correctOptionIndex) {
                score += question.marks || 1;
            }
        });
        
        const submission = await TestSubmission.findOneAndUpdate(
            { test: testId, student: studentId },
            { answers, score, submittedAt: new Date(), status: 'completed' },
            { new: true, upsert: true }
        );
        res.status(200).json({ message: 'Test submitted successfully!', score: submission.score, totalMarks: test.totalMarks });
    } catch (err) {
        res.status(400).json({ message: 'There was an error submitting your test.' });
    }
};