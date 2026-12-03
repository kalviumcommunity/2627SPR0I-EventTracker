const jwt = require("jsonwebtoken");

function authenticateSocket(socket, next) {
  const token = socket.handshake.auth?.token;

  if (!token) {
    return next(new Error("Authentication required."));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.userId) {
      return next(new Error("Invalid authentication token."));
    }

    // Store the verified user ID on the socket.
    socket.user = {
      id: decoded.userId,
    };

    next();
  } catch (error) {
    next(new Error("Invalid or expired login. Please log in again."));
  }
}

module.exports = authenticateSocket;
