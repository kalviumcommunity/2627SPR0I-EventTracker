require("dotenv").config();

// Validate required environment variables before startup
const requiredEnvVars = [
  "DATABASE_URL",
  "JWT_SECRET",
  "CLIENT_URL",
  "GOOGLE_CLIENT_ID",
];

const missingEnvVars = requiredEnvVars.filter(
  (variable) =>
    !process.env[variable] || !process.env[variable].trim()
);

if (missingEnvVars.length > 0) {
  console.error("Startup failed: Missing required environment variables:");

  missingEnvVars.forEach((variable) => {
    console.error(`- ${variable}`);
  });

  process.exit(1);
}

const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const {
  connectDB,
  probeDatabase,
  logDatabaseFailure,
} = require("./config/db");

const authenticateSocket = require("./middleware/socketAuth");
const registerChatHandlers = require("./sockets/chat");

const authRoutes = require("./routes/auth");
const boardRoutes = require("./routes/boards");
const dutyRoutes = require("./routes/duties");
const messageRoutes = require("./routes/messages");

const app = express();
app.set("trust proxy", 1);

// Middleware
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    allowedHeaders: ["Content-Type", "Authorization"],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  })
);

app.use(express.json());

// Existing REST API routes
app.use("/auth", authRoutes);
app.use("/boards", boardRoutes);
app.use("/duties", dutyRoutes);
app.use("/messages", messageRoutes);

// Health check
app.get("/health", async (req, res) => {
  try {
    await probeDatabase();

    res.json({
      status: "healthy",
      message: "EventTracker backend and PostgreSQL are connected!",
    });
  } catch (error) {
    logDatabaseFailure(error);

    res.status(503).json({
      status: "unhealthy",
      message: "Database connection unavailable",
    });
  }
});

// Create the HTTP server
const httpServer = http.createServer(app);

// Attach Socket.IO to the same HTTP server
const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST"],
  },
});

// Authenticate every Socket.IO connection
io.use(authenticateSocket);

// Register board chat events
registerChatHandlers(io);

// Make Socket.IO available to Express routes if needed later
app.set("io", io);

// Start server after database connects
const startServer = async () => {
  await connectDB();

  const PORT = process.env.PORT || 5000;

  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
