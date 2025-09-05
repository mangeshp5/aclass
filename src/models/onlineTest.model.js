const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const OnlineTestSchema = new Schema({
    title: { 
        type: String, 
        required: true 
    },
    batch: { 
        type: Schema.Types.ObjectId, 
        ref: 'Batch', 
        required: true 
    },
    subject: {
        type: String,
        required: true
    },
    durationMinutes: { // Duration of the test in minutes
        type: Number, 
        required: true 
    },
    questions: [{ // An array of references to questions from the Question Bank
        type: Schema.Types.ObjectId,
        ref: 'Question'
    }],
    totalMarks: {
        type: Number,
        required: true
    },
    scheduledFor: {
        type: Date,
        required: true
    },
    isActive: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

module.exports = mongoose.model('OnlineTest', OnlineTestSchema);