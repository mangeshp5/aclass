const Message = require('../models/message.model');
const Student = require('../models/student.model');

/**
 * Controller for an Admin to send messages.
 * Handles sending to individuals, a batch, or all students.
 */
exports.sendMessage = async (req, res) => {
    try {
        const { title, body, recipientType, recipientId } = req.body;
        const senderId = req.user.id; // From auth middleware

        if (!title || !body || !recipientType) {
            return res.status(400).json({ message: 'Title, body, and recipient type are required.' });
        }

        let recipients = [];

        if (recipientType === 'all') {
            recipients = await Student.find({ status: 'active' }).select('_id');
        } else if (recipientType === 'batch') {
            if (!recipientId) return res.status(400).json({ message: 'Batch ID is required.' });
            recipients = await Student.find({ batch: recipientId, status: 'active' }).select('_id');
        } else if (recipientType === 'student') {
            if (!recipientId) return res.status(400).json({ message: 'Student ID is required.' });
            recipients.push({ _id: recipientId });
        } else {
            return res.status(400).json({ message: 'Invalid recipient type.' });
        }

        if (recipients.length === 0) {
            return res.status(404).json({ message: 'No recipients found for the selected criteria.' });
        }

        // Create a separate message document for each recipient
        const messagesToCreate = recipients.map(student => ({
            sender: senderId,
            recipient: student._id,
            title,
            body
        }));

        await Message.insertMany(messagesToCreate);

        res.status(201).json({ message: `Message sent successfully to ${recipients.length} student(s).` });

    } catch (err) {
        console.error("SEND MESSAGE ERROR:", err);
        res.status(500).json({ message: 'Failed to send message.' });
    }
};

/**
 * Controller for a Student to fetch their messages.
 */
exports.getMyMessages = async (req, res) => {
    try {
        const studentId = req.user.profileId; // From auth middleware

        // Find all messages for the logged-in student, newest first
        const messages = await Message.find({ recipient: studentId })
            .sort({ createdAt: -1 })
            .limit(20); // Limit to the last 20 messages for performance

        res.status(200).json(messages);
    } catch (err) {
        console.error("GET MY MESSAGES ERROR:", err);
        res.status(500).json({ message: 'Failed to fetch messages.' });
    }
};

/**
 * Controller for a Student to mark messages as read.
 */
exports.markMessagesAsRead = async (req, res) => {
    try {
        const studentId = req.user.profileId;
        // Mark all unread messages for this student as read
        await Message.updateMany(
            { recipient: studentId, isRead: false },
            { $set: { isRead: true } }
        );
        res.status(200).json({ message: 'Messages marked as read.' });
    } catch (err) {
        res.status(500).json({ message: 'Failed to update messages.' });
    }
};