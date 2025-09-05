const User = require('../models/user.model');
const jwt = require('jsonwebtoken');

const signToken = (user) => {
    return jwt.sign(
        { id: user._id, role: user.role, profileId: user.profileId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
    );
};

// --- LOGIN ---
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ status: 'fail', message: 'Please provide both email and password.' });
        }
        const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ status: 'fail', message: 'Incorrect email or password.' });
        }
        const token = signToken(user);
        res.status(200).json({
            status: 'success', token, data: { role: user.role, name: user.name }
        });
    } catch (err) {
        res.status(500).json({ status: 'error', message: 'An internal error occurred.' });
    }
};

// The 'register' function has been removed from here.