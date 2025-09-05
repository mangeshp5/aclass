const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const QuestionSchema = new Schema({
    subject: { 
        type: String, 
        required: true 
    },
    questionText: { 
        type: String, 
        required: true 
    },
    options: [{ // Array of strings for the options
        type: String, 
        required: true 
    }],
    correctOptionIndex: { // The index (0, 1, 2, 3) of the correct answer in the options array
        type: Number, 
        required: true 
    },
    marks: {
        type: Number,
        default: 1
    },
    createdBy: {
        type: Schema.Types.ObjectId,
        ref: 'User'
    }
}, { timestamps: true });

module.exports = mongoose.model('Question', QuestionSchema);