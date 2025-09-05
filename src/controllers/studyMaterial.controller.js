const fs = require('fs'); // Node.js File System module, needed for deleting files
const path = require('path'); // Node.js Path module
const StudyMaterial = require('../models/studyMaterial.model');
const Student = require('../models/student.model');

// --- Admin Function ---
exports.uploadMaterial = async (req, res) => {
    try {
        const { title, description, batch } = req.body;
        
        // Multer attaches the file info to req.file
        if (!req.file) {
            return res.status(400).json({ message: 'No file was uploaded.' });
        }
        
        const newMaterial = new StudyMaterial({
            title,
            description,
            batch,
            fileName: req.file.originalname,
            filePath: req.file.path, // Path where multer saved the file
            fileType: req.file.mimetype,
            uploadedBy: req.user.id
        });

        await newMaterial.save();
        res.status(201).json({ message: 'Study material uploaded successfully!', data: newMaterial });

    } catch (err) {
        console.error("UPLOAD MATERIAL ERROR:", err);
        res.status(500).json({ message: 'Failed to upload study material.' });
    }
};
exports.getAllMaterials = async (req, res) => {
    try {
        const materials = await StudyMaterial.find({})
            .sort({ createdAt: -1 })
            .populate('batch', 'name') // Populate the batch name
            .populate('uploadedBy', 'name'); // Populate the admin's name

        res.status(200).json(materials);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch study materials.' });
    }
};

/**
 * Controller for an Admin to delete a study material record and its associated file.
 */
exports.deleteMaterial = async (req, res) => {
    try {
        const { materialId } = req.params;

        // 1. Find the database record for the material
        const material = await StudyMaterial.findById(materialId);
        if (!material) {
            return res.status(404).json({ message: 'Study material not found.' });
        }

        // 2. Delete the physical file from the server's 'uploads' folder
        const filePath = path.join(__dirname, '..', '..', material.filePath); // Construct absolute path
        fs.unlink(filePath, (err) => {
            if (err) {
                // Log the error but don't stop the process, as the DB record is more important
                console.error(`Failed to delete file from server: ${filePath}`, err);
            } else {
                console.log(`Successfully deleted file: ${filePath}`);
            }
        });

        // 3. Delete the record from the database
        await StudyMaterial.findByIdAndDelete(materialId);

        res.status(200).json({ message: 'Study material deleted successfully.' });

    } catch (err) {
        console.error("DELETE MATERIAL ERROR:", err);
        res.status(500).json({ message: 'Failed to delete study material.' });
    }
};


// --- Student Function ---
exports.getMyStudyMaterials = async (req, res) => {
    try {
        const student = await Student.findById(req.user.profileId);
        if (!student || !student.batch) {
            return res.status(404).json({ message: 'You are not assigned to a batch.' });
        }

        const materials = await StudyMaterial.find({ batch: student.batch })
            .sort({ createdAt: -1 })
            .populate('uploadedBy', 'name'); // Show which admin uploaded it

        res.status(200).json(materials);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch study materials.' });
    }
};