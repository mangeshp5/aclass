const express = require('express');
const router = express.Router();
const multer = require('multer');
const studyMaterialController = require('../controllers/studyMaterial.controller');
const { protect, restrictTo } = require('../middleware/auth.middleware');

// --- Multer Configuration ---
// This tells multer where to save files and how to name them.
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/'); // Save files to the 'uploads' directory
    },
    filename: function (req, file, cb) {
        // Create a unique filename: timestamp + original name
        cb(null, `${Date.now()}-${file.originalname}`);
    }
});

const upload = multer({ storage: storage });


// --- Admin Route for Uploading ---
// The 'upload.single('materialFile')' is the multer middleware.
// It looks for a file in the form data with the field name 'materialFile'.
router.post(
    '/upload',
    protect,
    restrictTo('admin'),
    upload.single('materialFile'), // This must come before the controller
    studyMaterialController.uploadMaterial
);

// ================== NEW ADMIN ROUTES ==================
router.get('/', protect, restrictTo('admin'), studyMaterialController.getAllMaterials);
router.delete('/:materialId', protect, restrictTo('admin'), studyMaterialController.deleteMaterial);
// ======================================================

// --- Student Route for Fetching ---
router.get(
    '/my-materials',
    protect,
    restrictTo('student'),
    studyMaterialController.getMyStudyMaterials
);

module.exports = router;