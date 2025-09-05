const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./src/models/user.model');

// Load environment variables from .env file
dotenv.config();

// --- Configuration ---
const adminCredentials = {
    name: "Admin",
    email: "admin@edumanage.com",
    password: "admin123", // We will provide the plain-text password here
    role: "admin",
    isActive: true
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

const createAdminUser = async () => {
    await connectDB();

    try {
        // Check if admin already exists and delete it for a clean slate
        const existingAdmin = await User.findOne({ email: adminCredentials.email });
        if (existingAdmin) {
            console.log('Existing admin found. Deleting it first...');
            await User.deleteOne({ email: adminCredentials.email });
            console.log('Old admin deleted.');
        }

        // Create the new admin user.
        // The pre-save hook in user.model.js will AUTOMATICALLY hash the password.
        console.log('Creating new admin user...');
        const newAdmin = await User.create(adminCredentials);

        console.log('\n--- ADMIN USER CREATED SUCCESSFULLY ---');
        console.log('A new admin user has been created with the following details:');
        console.log(`  Name: ${newAdmin.name}`);
        console.log(`  Email: ${newAdmin.email}`);
        console.log(`  Password: "admin123" (it is now hashed in the database)`);
        console.log('------------------------------------');
        console.log('\nYou can now stop this script (Ctrl + C) and start your main server with "node server.js"');

    } catch (error) {
        console.error('Error creating admin user:', error);
    } finally {
        // Close the database connection
        mongoose.connection.close();
        process.exit();
    }
};

// Run the script
createAdminUser();