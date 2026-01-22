// src/server.js
import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import dotenv from "dotenv";
import connectDB from "./config/database.js";
import tableRoutes from "./routes/tableRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import errorHandler from "./middleware/errorHandler.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ==================== MIDDLEWARE ====================

// CORS configuration for frontend
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:3001",
      "http://127.0.0.1:3000",
      "http://172.26.208.1:3000",
      "http://192.168.77.135:3000",
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "ApplicationAccessKey",
      "x-user-id",
    ],
  }),
);

app.use(bodyParser.json({ limit: "50mb" }));
app.use(bodyParser.urlencoded({ limit: "50mb", extended: true }));
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  const { method, path } = req;
  const startTime = Date.now();

  // Log incoming request
  console.log(`\n📥 [BE API] ${method} ${path}`);

  if (method === "POST" && req.body) {
    const { Action, ...otherData } = req.body;
    if (Action) {
      console.log(`   Action: ${Action}`);
    }
    if (
      path.includes("/api/") &&
      !path.includes("/health") &&
      !path.includes("/auth")
    ) {
      console.log(
        `   Body:`,
        JSON.stringify(req.body).substring(0, 200) + "...",
      );
    }
  }

  // Log response when done
  const originalJson = res.json;
  res.json = function (data) {
    const duration = Date.now() - startTime;
    console.log(
      `✅ [BE API] ${res.statusCode} ${method} ${path} (${duration}ms)`,
    );
    if (data?.message) {
      console.log(`   Message: ${data.message}`);
    }
    if (data?.success === false) {
      console.log(`   Error:`, data.error || data);
    }
    return originalJson.call(this, data);
  };

  next();
});

// ==================== ROUTES ====================

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", message: "Server is running" });
});

// Auth routes
app.use("/api/auth", authRoutes);

// Table routes - Both formats supported:
// POST /api/tables/{tableName}/Action (new format)
// POST /api/{tableName}/Action (backward compatible with current frontend)
app.use("/api/tables", tableRoutes);
app.use("/api", tableRoutes);

// ==================== ERROR HANDLING ====================

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint not found",
    path: req.originalUrl,
  });
});

// Error handler middleware
app.use(errorHandler);

// ==================== DATABASE & SERVER ====================

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📊 API Health: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
