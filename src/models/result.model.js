const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ResultSchema = new Schema({
    exam: { 
        type: Schema.Types.ObjectId, 
        ref: 'Exam', 
        required: true 
    },
    student: { 
        type: Schema.Types.ObjectId, 
        ref: 'Student', 
        required: true 
    },
    batch: { // Denormalized for easier querying
        type: Schema.Types.ObjectId, 
        ref: 'Batch', 
        required: true 
    },
    marksObtained: { 
        type: Number, 
        required: true,
        default: 0
    }
}, { timestamps: true });

// Ensure a student has only one result entry per exam
ResultSchema.index({ exam: 1, student: 1 }, { unique: true });

module.exports = mongoose.model('Result', ResultSchema);