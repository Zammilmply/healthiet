function errorHandler(err, req, res, next) {
    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const messages = Object.values(err.errors).map(val => val.message);
        return res.status(400).json({
            success: false,
            message: messages.join(', ')
        });
    }

    // Custom error class (extend as needed)
    if (err.statusCode) {
        return res.status(err.statusCode).json({
            success: false,
            message: err.message
        });
    }

    // Default to 500 server error
    res.status(500).json({
        success: false,
        message: err.message || 'Server Error'
    });
}

module.exports = errorHandler;
