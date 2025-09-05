const mongoose = require('mongoose');
const Schema = mongoose.Schema;

/**
 * Defines the schema for a Message document.
 * A copy of a message is created for each individual recipient
 * to allow for individual read/unread status tracking.
 */
const MessageSchema = new Schema({
    sender: {
        type: Schema.Types.ObjectId,
        ref: 'User', // The admin's User ID who sent the message
        required: true
    },
    recipient: { 
        type: Schema.Types.ObjectId,
        ref: 'Student', // The specific student this message is for
        required: true,
        index: true // Add an index for faster message lookups per student
    },
    title: {
        type: String,
        required: [true, 'A message must have a title.'],
        trim: true
    },
    body: {
        type: String,
        required: [true, 'A message must have a body.']
    },
    isRead: {
        type: Boolean,
        default: false
    }
}, { timestamps: true }); // Automatically adds createdAt and updatedAt fields

module.exports = mongoose.model('Message', MessageSchema);