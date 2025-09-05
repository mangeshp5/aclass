const Student = require('../models/student.model');
const Fee = require('../models/fee.model');

exports.getFeeDefaulters = async (req, res) => {
    try {
        const defaulters = await Student.find({ $expr: { $gt: ["$totalFees", "$feesPaid"] } })
            .select('name studentId totalFees feesPaid contact')
            .populate('batch', 'name');
        res.json(defaulters);
    } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.getFeeCollectionReport = async (req, res) => {
    try {
        const { startDate, endDate } = req.query; // e.g., /api/reports/fee-collection?startDate=2024-01-01&endDate=2024-01-31
        
        const report = await Fee.find({
            paymentDate: {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        }).populate('student', 'name');
        
        res.json(report);
    } catch (err) { res.status(500).json({ message: err.message }); }
};