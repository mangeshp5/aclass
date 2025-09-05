const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const TestSubmissionSchema = new Schema({
    test: { 
        type: Schema.Types.ObjectId, 
        ref: 'OnlineTest', 
        required: true 
    },
    student: { 
        type: Schema.Types.ObjectId, 
        ref: 'Student', 
        required: true 
    },
    answers: [{ // Array of objects storing the student's selected answers
        question: { type: Schema.Types.ObjectId, ref: 'Question' },
        selectedOptionIndex: { type: Number } // -1 if not attempted
    }],
    score: { 
        type: Number,
        default: 0
    },
    startedAt: {
        type: Date
    },
    submittedAt: {
        type: Date
    },
    status: {
        type: String,
        enum: ['not_started', 'in_progress', 'completed'],
        default: 'not_started'
    }
}, { timestamps: true });

TestSubmissionSchema.index({ test: 1, student: 1 }, { unique: true });

module.exports = mongoose.model('TestSubmission', TestSubmissionSchema);