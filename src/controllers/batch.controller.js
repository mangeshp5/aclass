const Batch = require('../models/batch.model');
const Student = require('../models/student.model');
/**
 * Controller to get all batches, populating teacher names within the schedule.
 * Used to display the list of all batches on the admin page.
 */
exports.getAllBatches = async (req, res) => {
    try {
        const batches = await Batch.find().populate('schedule.teacher', 'name').sort({ name: 1 });
        res.status(200).json(batches);
    } catch (err) { 
        console.error("GET ALL BATCHES ERROR:", err);
        res.status(500).json({ message: 'Failed to retrieve batches.' }); 
    }
};

/**
 * Controller for an Admin to add a new batch with a complex schedule.
 * Called when the "Create Batch" form is submitted.
 */
exports.addBatch = async (req, res) => {
    try {
        const { name, schedule } = req.body;

        if (!name || !schedule || !Array.isArray(schedule) || schedule.length === 0) {
            return res.status(400).json({ message: 'Batch name and at least one schedule entry are required.' });
        }
        
        const newBatch = new Batch({ name, schedule });
        await newBatch.save();
        res.status(201).json({ message: 'Batch created successfully!', data: newBatch });
    } catch (err) {
        console.error("ADD BATCH ERROR:", err);
        if (err.code === 11000) {
            return res.status(400).json({ message: 'A batch with this name already exists.' });
        }
        res.status(400).json({ message: err.message }); 
    }
};

/**
 * Controller to get a single batch by its ID.
 * This is used to fetch data to populate the "Edit Batch" modal form.
 */
exports.getBatchById = async (req, res) => {
    try {
        const batch = await Batch.findById(req.params.id).populate('schedule.teacher', 'name');
        if (!batch) {
            return res.status(404).json({ message: 'Batch not found.' });
        }
        res.status(200).json(batch);
    } catch (err) {
        console.error("GET BATCH BY ID ERROR:", err);
        res.status(500).json({ message: 'Failed to retrieve batch details.' });
    }
};

/**
 * Controller to update an existing batch's details.
 * This is called when submitting the "Edit Batch" form.
 */
exports.updateBatch = async (req, res) => {
    try {
        const { name, schedule } = req.body;
        const updatedBatch = await Batch.findByIdAndUpdate(req.params.id, { name, schedule }, {
            new: true, // Return the updated document
            runValidators: true // Ensure updates adhere to schema rules
        });
        if (!updatedBatch) {
            return res.status(404).json({ message: 'Batch not found.' });
        }
        res.status(200).json({ message: 'Batch updated successfully!', data: updatedBatch });
    } catch (err) {
        console.error("UPDATE BATCH ERROR:", err);
        if (err.code === 11000) {
             return res.status(400).json({ message: 'A batch with this name already exists.' });
        }
        res.status(400).json({ message: err.message });
    }
};
exports.getMyBatchDetails = async (req, res) => {
    try {
        const studentId = req.user.profileId; // Get student from auth middleware

        // Find the student to get their batch ID
        const student = await Student.findById(studentId).select('batch');
        if (!student || !student.batch) {
            return res.status(404).json({ message: "You are not currently assigned to a batch." });
        }

        // Now fetch the full batch details using the found ID, and populate teacher names
        const batchDetails = await Batch.findById(student.batch).populate('schedule.teacher', 'name');
        if (!batchDetails) {
            return res.status(404).json({ message: "Your assigned batch could not be found." });
        }

        res.status(200).json(batchDetails);

    } catch (err) {
        console.error("GET MY BATCH DETAILS ERROR:", err);
        res.status(500).json({ message: "Failed to retrieve your batch details." });
    }
};