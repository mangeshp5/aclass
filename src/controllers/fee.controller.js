const Fee = require('../models/fee.model');
const Student = require('../models/student.model');

exports.getAllFeeRecords = async (req, res) => {
    try {
        const fees = await Fee.find().populate('student', 'name studentId').populate('batch', 'name').sort({ paymentDate: -1 });
        res.json(fees);
    } catch (err) { res.status(500).json({ message: err.message }); }
};

exports.collectFee = async (req, res) => {
    try {
        // Generate a unique receipt number
        req.body.receiptNumber = `RCPT-${Date.now()}`;
        
        const fee = new Fee(req.body);
        const newFee = await fee.save();

        // IMPORTANT: Update the student's feesPaid record
        await Student.findByIdAndUpdate(req.body.student, { $inc: { feesPaid: req.body.amount } });
        
        res.status(201).json(newFee);
    } catch (err) { res.status(400).json({ message: err.message }); }
};