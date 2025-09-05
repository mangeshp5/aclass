const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const StudyMaterialSchema = new Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    batch: {
        type: Schema.Types.ObjectId,
        ref: 'Batch',
        required: true
    },
    fileName: { // The original name of the file
        type: String,
        required: true
    },
    filePath: { // The path on the server where the file is stored
        type: String,
        required: true
    },
    fileType: { // e.g., 'application/pdf'
        type: String
    },
    uploadedBy: {
        type: Schema.Types.ObjectId,
        ref: 'User' // The admin who uploaded it
    }
}, { timestamps: true });

module.exports = mongoose.model('StudyMaterial', StudyMaterialSchema);