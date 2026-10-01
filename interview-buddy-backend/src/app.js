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

app.use(helmet());
app.use(cors({ origin: config.clientOrigin }));
app.use(express.json());
if (config.nodeEnv !== "test") {
  app.use(morgan("dev"));
}

app.use("/api", apiRoutes);

// 404 + error handlers must be registered after all routes.
app.use(notFound);
app.use(errorMiddleware);

export default app;
