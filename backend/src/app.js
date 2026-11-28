import settingsRoutes from "./routes/settings.js";
import express from "express";
import cors from "cors";
import "dotenv/config";

import authRoutes from "./routes/auth.js";
import kitchenRoutes from "./routes/kitchen.js";
import menuRoutes from "./routes/menu.js";
import adminRoutes from "./routes/admin.js";
import orderRoutes from "./routes/order.js";

const app = express();

// Global middleware
app.use(
  cors({
    // One or more comma-separated site addresses, e.g. https://scander.pages.dev
    origin: (process.env.FRONTEND_URL || "")
      .split(",")
      .map((value) => value.trim().replace(/\/+$/, ""))
      .filter(Boolean),
  })
);

app.use(express.json({ limit: "100kb" }));

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Scander backend is running",
  });
});

// Authentication routes
app.use("/auth", authRoutes);

app.use("/kitchen", kitchenRoutes);
app.use("/menu", menuRoutes);
app.use("/admin/settings", settingsRoutes);
app.use("/api/admin/settings", settingsRoutes);
app.use("/admin", adminRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/kitchen", kitchenRoutes);
// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    message: "Route not found",
  });
});

export default app;
