// Express app assembly: security + parsing + logging middleware, the /api
// router, then the 404 and central error handlers LAST (order matters).
// server.js imports this app and starts listening after the DB connects.

import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";

import { config } from "./config/env.js";
import apiRoutes from "./routes/index.js";
import { notFound } from "./middleware/notFound.middleware.js";
import { errorMiddleware } from "./middleware/error.middleware.js";

const app = express();

if (config.trustProxy) app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(helmet());
app.use(cors({ origin: config.corsOrigins }));
// Transcripts + code submissions are the largest bodies; 1 MB is ample.
app.use(express.json({ limit: "1mb" }));
if (config.nodeEnv !== "test") {
  app.use(morgan(config.nodeEnv === "production" ? "combined" : "dev"));
}

app.use("/api", apiRoutes);

// 404 + error handlers must be registered after all routes.
app.use(notFound);
app.use(errorMiddleware);

export default app;
