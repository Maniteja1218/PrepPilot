import express from "express";
import "dotenv/config";
import cors from "cors";
import helmet from "helmet";

import connectDB from "./config/db.js";
import interviewRoutes from "./routes/interviewRoutes.js";
import authRoutes from "./routes/authRoutes.js";

const app = express();
const PORT = process.env.PORT || 5000;

if (!process.env.CLIENT_URL) {
  throw new Error("CLIENT_URL is missing in .env");
}

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing from .env");
}

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Welcome to PrepPilot API!");
});

app.use("/api/interviews", interviewRoutes);
app.use("/api/auth", authRoutes);

await connectDB();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
