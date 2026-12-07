// Mongoose connection helper. server.js calls connectDB() before app.listen()
// so we never accept requests without a live database connection.

import mongoose from "mongoose";
import { config } from "./env.js";

/**
 * Connect to MongoDB. Resolves once connected; on failure it logs the cause and
 * exits the process (a server with no database is not useful).
 * @returns {Promise<void>}
 */
export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(config.mongodbUri);
    console.log(`[db] MongoDB connected: ${conn.connection.host}`);

    // Listen for post-connect errors (e.g. network blips, replica failover).
    mongoose.connection.on("error", (err) => {
      console.error("[db] MongoDB connection error:", err.message);
    });

    mongoose.connection.on("disconnected", () => {
      console.warn("[db] MongoDB disconnected");
    });
  } catch (err) {
    console.error("[db] MongoDB connection failed:", err.message);
    process.exit(1);
  }
};
