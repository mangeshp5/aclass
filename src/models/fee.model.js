const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const FeeSchema = new Schema({
    student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    batch: { type: Schema.Types.ObjectId, ref: 'Batch', required: true },
    amount: { type: Number, required: true },
    paymentDate: { type: Date, default: Date.now },
    receiptNumber: { type: String, required: true, unique: true },
    paymentMethod: { type: String, enum: ['Cash', 'Online', 'Cheque'], default: 'Cash' }
}, { timestamps: true });

module.exports = mongoose.model('Fee', FeeSchema);