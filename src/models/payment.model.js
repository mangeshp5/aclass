const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const PaymentSchema = new Schema({
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    amount: { type: Number, required: true },
    upiTransactionId: { type: String, required: true, trim: true },
    screenshotPath: { type: String, required: true }, // This is REQUIRED
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    paymentDate: { type: Date, default: Date.now }
}, { timestamps: true });
module.exports = mongoose.model('Payment', PaymentSchema);