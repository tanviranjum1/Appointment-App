const mongoose = require("mongoose");
const colors = require("colors");
require("dotenv").config();
const connectDB = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is required");
    }
    const mongoURI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/appointment-app-test";
    if (process.env.NODE_ENV !== "production") {
      const target = new URL(mongoURI);
      const databaseName = target.pathname.replace(/^\//, "").split("?")[0];
      if (!["localhost", "127.0.0.1", "[::1]"].includes(target.hostname) || databaseName !== "appointment-app-test") {
        throw new Error("Development startup is restricted to local appointment-app-test; use npm run dev:local");
      }
    }
    const conn = await mongoose.connect(mongoURI);
    console.log(
      colors.cyan.underline(`MongoDB Connected : ${conn.connection.host}`)
    );
  } catch (e) {
    console.error(
      colors.red(`MongoDB Connection Error: ${e.message}`)
    );
    console.log(colors.yellow("Please make sure MongoDB is running or check your connection string"));
    throw e;
  }
};

module.exports = connectDB;

