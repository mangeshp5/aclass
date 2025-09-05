const Student = require('../models/student.model');
const User = require('../models/user.model'); // Required for creating user accounts

/**
 * Controller for an Admin to add a new student.
 * Creates both the student profile and their user login credentials.
 */
exports.addStudent = async (req, res) => {
    try {
        const { name, studentId, contact, batch, totalFees, email, password } = req.body;

        // --- Validation ---
        if (!name || !studentId || !email || !password || !batch) {
            return res.status(400).json({ message: 'Please fill out all required fields.' });
        }
        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
        }

        // --- Uniqueness Checks ---
        if (await User.findOne({ email })) {
            return res.status(400).json({ message: 'A user with this email address already exists.' });
        }
        if (await Student.findOne({ studentId })) {
            return res.status(400).json({ message: 'A student with this Student ID already exists.' });
        }
        
        // --- Create Student Profile ---
        const newStudentProfile = await Student.create({
            name, studentId, contact, batch, totalFees: totalFees || 0, status: 'active'
        });

        // --- Create User Login ---
        await User.create({
            name: newStudentProfile.name,
            email,
            password,
            role: 'student',
            profileId: newStudentProfile._id
        });

        res.status(201).json({ 
            message: 'Student and their login account created successfully!', 
            data: newStudentProfile 
        });

    } catch (err) {
        console.error("ADD STUDENT CONTROLLER ERROR:", err);
        if (err.name === 'ValidationError') {
            return res.status(400).json({ message: err.message });
        }
        res.status(500).json({ message: 'Failed to add student due to a server error.' });
    }
};

/**
 * Controller to get all students, populated with their batch name.
 */
exports.getAllStudents = async (req, res) => {
    try {
        const students = await Student.find().populate('batch', 'name').sort({ createdAt: -1 });
        res.status(200).json(students);
    } catch (err) { 
        res.status(500).json({ message: 'Failed to retrieve students.' }); 
    }
};

/**
 * Controller to get a single student by their ID.
 * This is used to populate the "Edit" modal form.
 */
exports.getStudentById = async (req, res) => {
    try {
        const student = await Student.findById(req.params.id).populate('batch', 'name');
        if (!student) {
            return res.status(404).json({ message: 'Student not found.' });
        }
        res.status(200).json(student);
    } catch (err) {
        res.status(500).json({ message: 'Failed to retrieve student details.' });
    }
};

/**
 * Controller to update an existing student's details.
 * This is called when the "Edit" modal form is submitted.
 */
exports.updateStudent = async (req, res) => {
    try {
        const updatedStudent = await Student.findByIdAndUpdate(req.params.id, req.body, { 
            new: true, // Return the updated document
            runValidators: true // Ensure updates adhere to schema rules
        });
        if (!updatedStudent) {
            return res.status(404).json({ message: 'Student not found' });
        }
        res.status(200).json({ message: 'Student updated successfully!', data: updatedStudent });
    } catch (err) {
        // Handle potential duplicate key errors on update (e.g., studentId)
        if (err.code === 11000) {
            const field = Object.keys(err.keyPattern)[0];
            return res.status(400).json({ message: `A student with this ${field} already exists.` });
        }
        res.status(400).json({ message: err.message });
    }
};