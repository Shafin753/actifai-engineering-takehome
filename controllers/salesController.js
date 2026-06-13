const queries = require("../queries");

// Fetch sales with optional filtering and pagination
exports.getAllSales = async (req, res) => {
  try {
    const { userId, month, year, limit = 100, offset = 0 } = req.query;
    const result = await queries.getAllSales(
      userId,
      month,
      year,
      limit,
      offset,
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get sales data grouped by time period (day/week/month)
exports.getSalesTimeSeries = async (req, res) => {
  try {
    const { type, id, granularity = "day", year } = req.query;

    if (!type || !id || !year) {
      return res
        .status(400)
        .json({ error: "type, id, and year query parameters are required" });
    }

    if (!["user", "group"].includes(type)) {
      return res.status(400).json({ error: 'type must be "user" or "group"' });
    }

    if (!["day", "week", "month"].includes(granularity)) {
      return res
        .status(400)
        .json({ error: 'granularity must be "day", "week", or "month"' });
    }

    const result = await queries.getSalesTimeSeries(
      type,
      id,
      granularity,
      year,
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get overall dashboard stats (total users, revenue, etc.)
exports.getDashboardSummary = async (req, res) => {
  try {
    const { month, year } = req.query;
    const result = await queries.getDashboardSummary(month, year);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Rank top performing users or groups by revenue
exports.getTopPerformers = async (req, res) => {
  try {
    const { type = "user", limit = 10, month, year } = req.query;

    if (!["user", "group"].includes(type)) {
      return res.status(400).json({ error: 'type must be "user" or "group"' });
    }

    const result = await queries.getTopPerformers(type, limit, month, year);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
