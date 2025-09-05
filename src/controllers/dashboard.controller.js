const Student = require('../models/student.model');
const Batch = require('../models/batch.model');
const Fee = require('../models/fee.model');

// This is a REAL controller that will query your database
exports.getDashboardStats = async (req, res) => {
    try {
        // --- Calculate Stats ---
        const totalStudents = await Student.countDocuments({ status: 'active' });
        const activeBatches = await Batch.countDocuments({ status: 'running' });

        // Students this month
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);
        const studentsThisMonth = await Student.countDocuments({ createdAt: { $gte: startOfMonth } });

        // Monthly Revenue
        const feePaymentsThisMonth = await Fee.find({ paymentDate: { $gte: startOfMonth } });
        const monthlyRevenue = feePaymentsThisMonth.reduce((acc, payment) => acc + payment.amount, 0);

        // Pending Fees
        const students = await Student.find({ status: 'active' });
        let totalPendingFees = 0;
        let studentsWithPendingFees = 0;
        for (const student of students) {
            const pending = student.totalFees - student.feesPaid;
            if (pending > 0) {
                totalPendingFees += pending;
                studentsWithPendingFees++;
            }
        }
        
        // --- Dummy Data for UI elements not yet calculated ---
        // In a real app, these would come from settings or more complex queries
        const studentCapacityPercentage = 75; 
        const revenueChangePercentage = 8;
        const revenueTargetPercentage = 80;
        const averageAttendance = 92;
        const feeCollectionPercentage = 86;

        res.json({
            totalStudents,
            studentsThisMonth,
            studentCapacityPercentage,
            activeBatches,
            monthlyRevenue,
            revenueChangePercentage,
            revenueTargetPercentage,
            pendingFees: totalPendingFees,
            studentsWithPendingFees,
            performanceMetrics: {
                averageAttendance: averageAttendance,
                feeCollection: feeCollectionPercentage,
            }
        });

    } catch (error) {
        console.error("Dashboard Error:", error);
        res.status(500).json({ message: 'Server Error' });
    }
};