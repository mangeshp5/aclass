const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

/**
 * Middleware to protect routes. It verifies the JWT from the request header.
 */
exports.protect = async (req, res, next) => {
    let token;
    
    // 1. Get token from the Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        console.log('[AUTH MIDDLEWARE] FAIL: No token found in headers.');
        // Return a JSON error message, which is better for APIs
        return res.status(401).json({ status: 'fail', message: 'Access Denied. No token provided. Please log in.' });
    }

    try {
        // 2. Verify the token using the secret from your .env file
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log('[AUTH MIDDLEWARE] Token decoded successfully. Payload:', decoded);

        // 3. Check if the user associated with this token still exists in the database
        const currentUser = await User.findById(decoded.id);
        if (!currentUser) {
            console.log('[AUTH MIDDLEWARE] FAIL: User belonging to this token no longer exists.');
            return res.status(401).json({ status: 'fail', message: 'User not found. Please log in again.' });
        }

        // 4. Grant access to the protected route and attach the user object to the request
        req.user = currentUser;
        console.log('[AUTH MIDDLEWARE] SUCCESS: User attached to request. User role:', req.user.role);
        
        // Proceed to the next middleware in the chain (e.g., restrictTo)
        next();

    } catch (err) {
        // This catch block handles errors from jwt.verify (e.g., expired or malformed token)
        console.log('[AUTH MIDDLEWARE] FAIL: Invalid token.', err.message);
        return res.status(401).json({ status: 'fail', message: 'Invalid or expired token. Please log in again.' });
    }
};

/**
 * Middleware to restrict access to specific roles.
 * This should always be used *after* the 'protect' middleware.
 */
exports.restrictTo = (...roles) => {
    return (req, res, next) => {
        // 'req.user' is guaranteed to exist here because 'protect' runs first.
        if (!roles.includes(req.user.role)) {
            console.log(`[AUTH MIDDLEWARE] FORBIDDEN: User with role '${req.user.role}' tried to access a route restricted to '${roles.join(', ')}'.`);
            return res.status(403).json({ status: 'fail', message: 'You do not have permission to perform this action.' });
        }
        
        // If the user's role is in the allowed list, proceed.
        next();
    };
};