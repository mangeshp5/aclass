const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const ExamSchema = new Schema({
    name: { 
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
    date: { 
        type: Date, 
        required: true 
    },
    totalMarks: { 
        type: Number, 
        required: true 
    }
}, { timestamps: true });

module.exports = mongoose.model('Exam', ExamSchema);