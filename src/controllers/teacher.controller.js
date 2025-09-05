const Teacher = require('../models/teacher.model');

// Make sure 'exports.' is at the beginning of the function definition
exports.getAllTeachers = async (req, res) => {
    try {
        const teachers = await Teacher.find().sort({ name: 1 });
        res.json(teachers);
    } catch (err) { 
        res.status(500).json({ message: err.message }); 
    }
};

// Make sure 'exports.' is also here
exports.addTeacher = async (req, res) => {
    try {
        const teacher = new Teacher(req.body);
        const newTeacher = await teacher.save();
        res.status(201).json(newTeacher);
    } catch (err) { 
        res.status(400).json({ message: err.message }); 
    }
};