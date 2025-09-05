const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./src/models/user.model');
const Student = require('./src/models/student.model');
const Batch = require('./src/models/batch.model'); // We need this to get a valid batch ID

dotenv.config();

// --- Configuration ---
const studentCredentials = {
    name: "Priya Singh",
    studentId: "S102", // This will be the student's ID
    email: "student@test.com",
    password: "password123", // The script will hash this
    role: "student",
    totalFees: 50000,
    contact: "9876543210"
};
// ---------------------

const DB = process.env.MONGO_URI;

const connectDB = async () => {
    try {
        await mongoose.connect(DB);
        console.log('MongoDB connection successful for script!');
    } catch (err) {
        console.error('MongoDB connection failed:', err.message);
        process.exit(1);
    }
};

const createStudentUser = async () => {
    await connectDB();

    try {
        // Clean up old data for a fresh start
        await User.deleteOne({ email: studentCredentials.email });
        await Student.deleteOne({ studentId: studentCredentials.studentId });
        console.log('Cleaned up any old student data.');

        // Find the first available batch to assign the student to
        const firstBatch = await Batch.findOne();
        if (!firstBatch) {
            throw new Error("CRITICAL: No batches found in the database. Please create a batch first using the admin panel.");
        }
        console.log(`Found a batch to use: "${firstBatch.name}"`);

        // 1. Create the Student Profile
        console.log('Creating new student profile...');
        const newStudentProfile = await Student.create({
            name: studentCredentials.name,
            studentId: studentCredentials.studentId,
            contact: studentCredentials.contact,
            batch: firstBatch._id, // Assign to the first batch found
            totalFees: studentCredentials.totalFees,
        });
        console.log(`Student profile created with ID: ${newStudentProfile._id}`);

        // 2. Create the User Login, which will be automatically hashed
        console.log('Creating new user login...');
        const newUser = await User.create({
            name: studentCredentials.name,
            email: studentCredentials.email,
            password: studentCredentials.password,
            role: 'student',
            profileId: newStudentProfile._id // The crucial link
        });

        console.log('\n--- STUDENT USER CREATED SUCCESSFULLY ---');
        console.log('A new student user has been created and linked with the following details:');
        console.log(`  Name: ${newUser.name}`);
        console.log(`  Email: ${newUser.email}`);
        console.log(`  Password: "password123" (it is now correctly hashed in the database)`);
        console.log(`  Linked to Student Profile ID: ${newUser.profileId}`);
        console.log('------------------------------------');
        console.log('\nYou can now stop this script (Ctrl + C) and start your main server with "node server.js"');

    } catch (error) {
        console.error('Error creating student user:', error.message);
    } finally {
        mongoose.connection.close();
        process.exit();
    }
};

// Run the script
createStudentUser();