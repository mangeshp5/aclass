const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const TeacherSchema = new Schema({
    name: { type: String, required: true },
    contact: { type: String, required: true },
    subject: { type: String, required: true },
    salaryType: { type: String, enum: ['hourly', 'monthly', 'weekly'], required: true },
    salaryAmount: { type: Number, required: true },
    joiningDate: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('Teacher', TeacherSchema);