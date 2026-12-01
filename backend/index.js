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

const {
  connectDB,
  probeDatabase,
  logDatabaseFailure,
} = require("./config/db");

const authRoutes = require("./routes/auth");
const boardRoutes = require("./routes/boards");
const dutyRoutes = require("./routes/duties");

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

// Routes
app.use("/auth", authRoutes);
app.use("/boards", boardRoutes);
app.use("/duties", dutyRoutes);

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

// Start server after database connects
const startServer = async () => {
  await connectDB();

  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
