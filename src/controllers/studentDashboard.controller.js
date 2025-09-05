const Student = require('../models/student.model');
const Attendance = require('../models/attendance.model');
const Fee = require('../models/fee.model');
const OnlineTest = require('../models/onlineTest.model');
const TestSubmission = require('../models/testSubmission.model');
const User = require('../models/user.model'); // This line is critical and now included.

/**
 * Controller to fetch all data needed for the main student dashboard page.
 */
exports.getDashboardData = async (req, res) => {
    try {
        const studentId = req.user.profileId; 
        if (!studentId) {
            return res.status(400).json({ message: 'User profile is not linked.' });
        }

        const student = await Student.findById(studentId).populate('batch', 'name subject');
        if (!student) {
            return res.status(404).json({ message: 'Student profile not found.' });
        }
        
        // Handle case where student is not in a batch yet
        if (!student.batch) {
            const feeHistoryPartial = await Fee.find({ student: studentId }).sort({ paymentDate: -1 }).limit(5);
            return res.status(200).json({
                studentDetails: student,
                feeStatus: { totalFees: student.totalFees, feesPaid: student.feesPaid, pending: student.totalFees - student.feesPaid },
                feeHistory: feeHistoryPartial,
                attendanceDetails: { total: 0, present: 0, percentage: 100 },
                onlineTests: [],
                message: "You are not currently assigned to a batch."
            });
        }
        
        const batchId = student.batch._id;

        // Fetch remaining data in parallel
        const [feeHistory, totalClasses, presentClasses, allTestsForBatch, studentSubmissions] = await Promise.all([
            Fee.find({ student: studentId }).sort({ paymentDate: -1 }).limit(5),
            Attendance.countDocuments({ batch: batchId }),
            Attendance.countDocuments({ batch: batchId, presentStudents: studentId }),
            OnlineTest.find({ batch: batchId, isActive: true }).sort({ scheduledFor: 1 }),
            TestSubmission.find({ student: studentId }).select('test status')
        ]);
        
        const submissionStatusMap = new Map();
        studentSubmissions.forEach(sub => {
            submissionStatusMap.set(sub.test.toString(), sub.status);
        });

        const testsWithStatus = allTestsForBatch.map(test => ({
            ...test.toObject(),
            submissionStatus: submissionStatusMap.get(test._id.toString()) || 'not_started'
        }));

        const feeStatus = {
            totalFees: student.totalFees,
            feesPaid: student.feesPaid,
            pending: student.totalFees - student.feesPaid
        };
        const attendancePercentage = totalClasses > 0 ? Math.round((presentClasses / totalClasses) * 100) : 100;
        
        res.status(200).json({
            studentDetails: student,
            feeStatus,
            feeHistory,
            attendanceDetails: { total: totalClasses, present: presentClasses, percentage: attendancePercentage },
            onlineTests: testsWithStatus
        });
    } catch (err) {
        console.error("GET DASHBOARD DATA ERROR:", err);
        res.status(500).json({ message: 'A server error occurred while fetching your dashboard data.' });
    }
};

/**
 * Controller to fetch a student's entire test submission history.
 */
exports.getTestHistory = async (req, res) => {
    try {
        const studentId = req.user.profileId;
        const submissions = await TestSubmission.find({ student: studentId })
            .sort({ submittedAt: -1 })
            .populate({
                path: 'test',
                select: 'title subject totalMarks questions',
                populate: {
                    path: 'questions',
                    model: 'Question',
                    select: 'questionText options correctOptionIndex'
                }
            });

        const validSubmissions = submissions.filter(sub => sub.test);
        res.status(200).json(validSubmissions);
    } catch (err) {
        console.error("GET TEST HISTORY ERROR:", err);
        res.status(500).json({ message: 'Failed to load test history.' });
    }
};

/**
 * Controller for a student to get their OWN profile details for editing.
 */
exports.getMyProfile = async (req, res) => {
    try {
        const studentId = req.user.profileId;
        console.log(`[GET PROFILE] Fetching profile for student ID: ${studentId}`);

        // Fetch both student profile and user login data in parallel
        const [student, user] = await Promise.all([
            Student.findById(studentId).populate('batch', 'name'),
            User.findOne({ profileId: studentId }).select('email name')
        ]);

        if (!student || !user) {
            return res.status(404).json({ message: 'Your profile data could not be found.' });
        }
        
        // Combine the information into a single object to send to the frontend
        const profileData = {
            ...student.toObject(),
            email: user.email
        };

        res.status(200).json(profileData);
    } catch (err) {
        console.error("GET MY PROFILE ERROR:", err);
        res.status(500).json({ message: 'Failed to retrieve your profile.' });
    }
};

/**
 * Controller for a student to update their OWN profile.
 */
exports.updateMyProfile = async (req, res) => {
    try {
        const studentId = req.user.profileId;
        const { name, contact, password } = req.body;

        // Update the Student Profile document
        await Student.findByIdAndUpdate(studentId, 
            { name, contact }, 
            { new: true, runValidators: true }
        );

        // Find the corresponding User document
        const user = await User.findOne({ profileId: studentId });
        if (!user) {
            throw new Error('User login not found for this profile.');
        }

        // Sync the name and update password if provided
        user.name = name;
        if (password && password.length >= 6) {
            user.password = password; // The pre-save hook in user.model.js will hash this
        }
        await user.save(); // Calling .save() triggers the hashing middleware

        res.status(200).json({ message: 'Your profile has been updated successfully.' });

    } catch (err) {
        console.error("UPDATE MY PROFILE ERROR:", err);
        res.status(400).json({ message: err.message || 'Failed to update your profile.' });
    }
};