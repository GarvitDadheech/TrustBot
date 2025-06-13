// Load environment variables first, before any other imports
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import { handleTwitterWebhook } from "./controllers/webhookController";
import morgan from "morgan";
import { logger } from "./utils/logger";

// Initialize express app
const app = express();
app.use(morgan("dev"));
app.use(express.json());

// Define constants
const PORT = process.env.PORT || 3000;

// Log environment status
logger.info("Environment variables loaded");
if (!process.env.TWITTER_API_KEY) {
  logger.warn("TWITTER_API_KEY is not set in environment variables");
}

// Check for OpenRouter API key
if (!process.env.OPENROUTER_API_KEY) {
  logger.info(
    "OPENROUTER_API_KEY not found in environment variables, using default key",
  );
}

// Routes
app.post("/api/v1/webhook/twitter", handleTwitterWebhook);

// Health check endpoint
app.get("/health", (_, res) => {
  res.status(200).json({
    status: "ok",
    message: "ProjectRugGuard Twitter bot is active",
    timestamp: new Date().toISOString(),
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info("ProjectRugGuard Twitter bot is active");
});
