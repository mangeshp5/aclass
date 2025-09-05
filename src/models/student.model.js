const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const StudentSchema = new Schema({
    name: { type: String, required: true },
    studentId: { type: String, required: true, unique: true },
    admissionDate: { type: Date, default: Date.now },
    batch: { type: Schema.Types.ObjectId, ref: 'Batch' },
    contact: { type: String, required: true },
    guardianName: { type: String },
    guardianContact: { type: String },
    photoUrl: { type: String },
    status: { type: String, enum: ['active', 'inactive', 'dropped'], default: 'active' },
    totalFees: { type: Number, required: true, default: 0 },
    feesPaid: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Student', StudentSchema);