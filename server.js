"use strict";

const express = require("express");
const pgClient = require("./db");
const seeder = require("./seed");

const userRoutes = require("./routes/users");
const groupRoutes = require("./routes/groups");
const salesRoutes = require("./routes/sales");
const dashboardRoutes = require("./routes/dashboard");

const PORT = 3000;
const HOST = "0.0.0.0";

async function start() {
  await seeder.seedDatabase();
  await pgClient.connect();

  const app = express();
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.send("Hello World");
  });

  app.use("/users", userRoutes);
  app.use("/groups", groupRoutes);
  app.use("/sales", salesRoutes);
  app.use("/dashboard", dashboardRoutes);

  app.listen(PORT, HOST);
  console.log(`Server is running on http://${HOST}:${PORT}`);
}

start();
