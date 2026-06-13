"use strict";

const express = require("express");
const { Client } = require("pg");
const seeder = require("./seed");

// Constants
const PORT = 3000;
const HOST = "0.0.0.0";

// Database client
const pgClient = new Client({
  host: "db",
  port: "5432",
  user: "user",
  password: "pass",
  database: "actifai",
});

async function start() {
  // Seed the database
  await seeder.seedDatabase();

  // Connect to database
  await pgClient.connect();

  // App
  const app = express();
  app.use(express.json());

  app.get("/health", (req, res) => {
    res.send("Hello World");
  });

  // GET /users - List all users with their group memberships
  app.get("/users", async (req, res) => {
    try {
      const query = `
        SELECT u.id, u.name, u.role, array_agg(ug.group_id) as group_ids
        FROM users u
        LEFT JOIN user_groups ug ON u.id = ug.user_id
        GROUP BY u.id
        ORDER BY u.id;
      `;
      const result = await pgClient.query(query);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /users/:userId - Get specific user details
  app.get("/users/:userId", async (req, res) => {
    try {
      const { userId } = req.params;
      const query = `
        SELECT u.id, u.name, u.role, array_agg(g.id) as group_ids, array_agg(g.name) as groups
        FROM users u
        LEFT JOIN user_groups ug ON u.id = ug.user_id
        LEFT JOIN groups g ON ug.group_id = g.id
        WHERE u.id = $1
        GROUP BY u.id;
      `;
      const result = await pgClient.query(query, [userId]);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /groups - List all groups with member counts
  app.get("/groups", async (req, res) => {
    try {
      const query = `
        SELECT g.id, g.name, COUNT(ug.user_id) as member_count
        FROM groups g
        LEFT JOIN user_groups ug ON g.id = ug.group_id
        GROUP BY g.id
        ORDER BY g.id;
      `;
      const result = await pgClient.query(query);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /groups/:groupId - Get specific group details
  app.get("/groups/:groupId", async (req, res) => {
    try {
      const { groupId } = req.params;
      const query = `
        SELECT g.id, g.name, array_agg(u.id) as user_ids, array_agg(u.name) as user_names
        FROM groups g
        LEFT JOIN user_groups ug ON g.id = ug.group_id
        LEFT JOIN users u ON ug.user_id = u.id
        WHERE g.id = $1
        GROUP BY g.id;
      `;
      const result = await pgClient.query(query, [groupId]);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Group not found" });
      }
      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /sales - Get all sales with optional filtering
  app.get("/sales", async (req, res) => {
    try {
      const { userId, month, year, limit = 100, offset = 0 } = req.query;
      let query =
        "SELECT s.id, s.user_id, u.name, s.amount, s.date FROM sales s JOIN users u ON s.user_id = u.id WHERE 1=1";
      const params = [];

      if (userId) {
        params.push(userId);
        query += ` AND s.user_id = $${params.length}`;
      }

      if (month && year) {
        params.push(year, month);
        query += ` AND EXTRACT(YEAR FROM s.date) = $${params.length - 1} AND EXTRACT(MONTH FROM s.date) = $${params.length}`;
      }

      query +=
        " ORDER BY s.date DESC LIMIT $" +
        (params.length + 1) +
        " OFFSET $" +
        (params.length + 2);
      params.push(limit, offset);

      const result = await pgClient.query(query, params);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /users/:userId/metrics - Get revenue metrics for a user for a specific month
  app.get("/users/:userId/metrics", async (req, res) => {
    try {
      const { userId } = req.params;
      const { month, year } = req.query;

      if (!month || !year) {
        return res
          .status(400)
          .json({ error: "month and year query parameters are required" });
      }

      const query = `
        SELECT 
          u.id,
          u.name,
          COUNT(s.id) as sale_count,
          SUM(s.amount) as total_revenue,
          AVG(s.amount)::numeric(10, 2) as avg_revenue,
          MIN(s.amount) as min_sale,
          MAX(s.amount) as max_sale
        FROM users u
        LEFT JOIN sales s ON u.id = s.user_id 
          AND EXTRACT(YEAR FROM s.date) = $1 
          AND EXTRACT(MONTH FROM s.date) = $2
        WHERE u.id = $3
        GROUP BY u.id, u.name;
      `;
      const result = await pgClient.query(query, [year, month, userId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /users/:userId/sales - Get all sales for a specific user
  app.get("/users/:userId/sales", async (req, res) => {
    try {
      const { userId } = req.params;
      const { month, year } = req.query;

      let query = `
        SELECT s.id, s.user_id, u.name, s.amount, s.date
        FROM sales s
        JOIN users u ON s.user_id = u.id
        WHERE s.user_id = $1
      `;
      const params = [userId];

      if (month && year) {
        query += ` AND EXTRACT(YEAR FROM s.date) = $2 AND EXTRACT(MONTH FROM s.date) = $3`;
        params.push(year, month);
      }

      query += ` ORDER BY s.date DESC;`;
      const result = await pgClient.query(query, params);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /groups/:groupId/metrics - Get revenue metrics for a group for a specific month
  app.get("/groups/:groupId/metrics", async (req, res) => {
    try {
      const { groupId } = req.params;
      const { month, year } = req.query;

      if (!month || !year) {
        return res
          .status(400)
          .json({ error: "month and year query parameters are required" });
      }

      const query = `
        SELECT 
          g.id,
          g.name,
          COUNT(s.id) as sale_count,
          COUNT(DISTINCT ug.user_id) as member_count,
          SUM(s.amount) as total_revenue,
          AVG(s.amount)::numeric(10, 2) as avg_revenue,
          MIN(s.amount) as min_sale,
          MAX(s.amount) as max_sale
        FROM groups g
        LEFT JOIN user_groups ug ON g.id = ug.group_id
        LEFT JOIN sales s ON ug.user_id = s.user_id 
          AND EXTRACT(YEAR FROM s.date) = $1 
          AND EXTRACT(MONTH FROM s.date) = $2
        WHERE g.id = $3
        GROUP BY g.id, g.name;
      `;
      const result = await pgClient.query(query, [year, month, groupId]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Group not found" });
      }

      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /groups/:groupId/sales - Get all sales for users in a specific group
  app.get("/groups/:groupId/sales", async (req, res) => {
    try {
      const { groupId } = req.params;
      const { month, year } = req.query;

      let query = `
        SELECT s.id, s.user_id, u.name, s.amount, s.date
        FROM sales s
        JOIN user_groups ug ON s.user_id = ug.user_id
        JOIN users u ON s.user_id = u.id
        WHERE ug.group_id = $1
      `;
      const params = [groupId];

      if (month && year) {
        query += ` AND EXTRACT(YEAR FROM s.date) = $2 AND EXTRACT(MONTH FROM s.date) = $3`;
        params.push(year, month);
      }

      query += ` ORDER BY s.date DESC;`;
      const result = await pgClient.query(query, params);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /sales/timeseries - Get time series data for sales
  // Query params: type (user/group), id (user_id or group_id), granularity (day/week/month), year
  app.get("/sales/timeseries", async (req, res) => {
    try {
      const { type, id, granularity = "day", year } = req.query;

      if (!type || !id || !year) {
        return res
          .status(400)
          .json({ error: "type, id, and year query parameters are required" });
      }

      if (!["user", "group"].includes(type)) {
        return res
          .status(400)
          .json({ error: 'type must be "user" or "group"' });
      }

      if (!["day", "week", "month"].includes(granularity)) {
        return res
          .status(400)
          .json({ error: 'granularity must be "day", "week", or "month"' });
      }

      let dateFormat;
      if (granularity === "day") {
        dateFormat = "TO_CHAR(s.date, 'YYYY-MM-DD')";
      } else if (granularity === "week") {
        dateFormat = "TO_CHAR(date_trunc('week', s.date), 'YYYY-MM-DD')";
      } else {
        dateFormat = "TO_CHAR(date_trunc('month', s.date), 'YYYY-MM')";
      }

      let query;
      const params = [year, id];

      if (type === "user") {
        query = `
          SELECT 
            ${dateFormat} as time_period,
            COUNT(s.id) as sale_count,
            SUM(s.amount) as total_revenue,
            AVG(s.amount)::numeric(10, 2) as avg_revenue,
            MIN(s.amount) as min_sale,
            MAX(s.amount) as max_sale
          FROM sales s
          WHERE EXTRACT(YEAR FROM s.date) = $1 AND s.user_id = $2
          GROUP BY ${dateFormat}
          ORDER BY ${dateFormat};
        `;
      } else {
        query = `
          SELECT 
            ${dateFormat} as time_period,
            COUNT(s.id) as sale_count,
            SUM(s.amount) as total_revenue,
            AVG(s.amount)::numeric(10, 2) as avg_revenue,
            MIN(s.amount) as min_sale,
            MAX(s.amount) as max_sale
          FROM sales s
          JOIN user_groups ug ON s.user_id = ug.user_id
          WHERE EXTRACT(YEAR FROM s.date) = $1 AND ug.group_id = $2
          GROUP BY ${dateFormat}
          ORDER BY ${dateFormat};
        `;
      }

      const result = await pgClient.query(query, params);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /dashboard/summary - Get overall summary statistics
  app.get("/dashboard/summary", async (req, res) => {
    try {
      const { month, year } = req.query;

      let userQuery = `
        SELECT 
          COUNT(DISTINCT u.id) as total_users,
          COUNT(DISTINCT s.user_id) as users_with_sales,
          SUM(s.amount)::numeric(15, 2) as total_revenue,
          AVG(s.amount)::numeric(10, 2) as avg_sale_amount
        FROM users u
        LEFT JOIN sales s ON u.id = s.user_id
      `;

      let groupQuery = `
        SELECT 
          COUNT(DISTINCT g.id) as total_groups,
          COUNT(DISTINCT ug.user_id) as total_group_members
        FROM groups g
        LEFT JOIN user_groups ug ON g.id = ug.group_id
      `;

      const params = [];

      if (month && year) {
        userQuery += ` WHERE EXTRACT(YEAR FROM s.date) = $1 AND EXTRACT(MONTH FROM s.date) = $2`;
        params.push(year, month);
      }

      const userResult = await pgClient.query(userQuery, params);
      const groupResult = await pgClient.query(groupQuery);

      res.json({
        ...userResult.rows[0],
        ...groupResult.rows[0],
        period:
          month && year
            ? `${year}-${String(month).padStart(2, "0")}`
            : "all_time",
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /dashboard/top-performers - Get top performing users/groups
  // Query params: type (user/group), limit (default 10), month, year
  app.get("/dashboard/top-performers", async (req, res) => {
    try {
      const { type = "user", limit = 10, month, year } = req.query;

      if (!["user", "group"].includes(type)) {
        return res
          .status(400)
          .json({ error: 'type must be "user" or "group"' });
      }

      let query;
      const params = [limit];

      if (type === "user") {
        query = `
          SELECT 
            u.id,
            u.name,
            COUNT(s.id) as sale_count,
            SUM(s.amount) as total_revenue,
            AVG(s.amount)::numeric(10, 2) as avg_revenue
          FROM users u
          LEFT JOIN sales s ON u.id = s.user_id
        `;

        if (month && year) {
          query += ` WHERE EXTRACT(YEAR FROM s.date) = $2 AND EXTRACT(MONTH FROM s.date) = $3`;
          params.push(year, month);
        }

        query += `
          GROUP BY u.id, u.name
          ORDER BY total_revenue DESC NULLS LAST
          LIMIT $1;
        `;
      } else {
        query = `
          SELECT 
            g.id,
            g.name,
            COUNT(s.id) as sale_count,
            SUM(s.amount) as total_revenue,
            AVG(s.amount)::numeric(10, 2) as avg_revenue,
            COUNT(DISTINCT ug.user_id) as member_count
          FROM groups g
          LEFT JOIN user_groups ug ON g.id = ug.group_id
          LEFT JOIN sales s ON ug.user_id = s.user_id
        `;

        if (month && year) {
          query += ` WHERE EXTRACT(YEAR FROM s.date) = $2 AND EXTRACT(MONTH FROM s.date) = $3`;
          params.push(year, month);
        }

        query += `
          GROUP BY g.id, g.name
          ORDER BY total_revenue DESC NULLS LAST
          LIMIT $1;
        `;
      }

      const result = await pgClient.query(query, params);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  app.listen(PORT, HOST);
  console.log(`Server is running on http://${HOST}:${PORT}`);
}

start();
