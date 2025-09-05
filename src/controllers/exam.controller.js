const Exam = require('../models/exam.model');

exports.createExam = async (req, res) => {
    try {
        const newExam = new Exam(req.body);
        await newExam.save();
        res.status(201).json(newExam);
    } catch (err) {
        res.status(400).json({ message: err.message });
    }
};

exports.getAllExams = async (req, res) => {
    try {
        const exams = await Exam.find().populate('batch', 'name').sort({ date: -1 });
        res.json(exams);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};