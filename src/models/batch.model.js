const mongoose = require('mongoose');
const Schema = mongoose.Schema;

// Define a sub-schema for individual class schedules within a batch
const ClassScheduleSchema = new Schema({
    subject: { 
        type: String, 
        required: true 
    },
    teacher: { 
        type: Schema.Types.ObjectId, 
        ref: 'Teacher', 
        required: true 
    },
    startTime: { 
        type: String, 
        required: true // e.g., "09:00"
    },
    endTime: { 
        type: String, 
        required: true // e.g., "10:00"
    },
    days: [{ // e.g., ["Mon", "Wed", "Fri"]
        type: String,
        enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        required: true
    }]
}, { _id: false }); // _id is not needed for this sub-document

const BatchSchema = new Schema({
    name: { 
        type: String, 
        required: true, 
        unique: true 
    },
    schedule: [ClassScheduleSchema], // A batch is now defined by an array of class schedules
    status: { 
        type: String, 
        enum: ['running', 'completed', 'upcoming'], 
        default: 'running' 
    },
}, { timestamps: true });

module.exports = mongoose.model('Batch', BatchSchema);