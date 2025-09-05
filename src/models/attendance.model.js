const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const AttendanceSchema = new Schema({
    date: { 
        type: Date, 
        required: true 
    },
    batch: { 
        type: Schema.Types.ObjectId, 
        ref: 'Batch', 
        required: true 
    },
    presentStudents: [{ 
        type: Schema.Types.ObjectId, 
        ref: 'Student' 
    }],
    absentStudents: [{ 
        type: Schema.Types.ObjectId, 
        ref: 'Student' 
    }],
    markedBy: { // Optional: To track who took the attendance
        type: Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

// To ensure one attendance record per batch per day
AttendanceSchema.index({ date: 1, batch: 1 }, { unique: true });

module.exports = mongoose.model('Attendance', AttendanceSchema);