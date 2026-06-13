const queries = require("../queries");

// Fetch all users in the system
exports.getAllUsers = async (req, res) => {
  try {
    const result = await queries.getUsers();
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get a specific user and their group memberships
exports.getUserById = async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await queries.getUserById(userId);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get sales records for a user, optionally filtered by month/year
exports.getUserSales = async (req, res) => {
  try {
    const { userId } = req.params;
    const { month, year } = req.query;

    const result = await queries.getUserSales(userId, month, year);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Calculate revenue metrics for a user in a specific month
exports.getUserMetrics = async (req, res) => {
  try {
    const { userId } = req.params;
    const { month, year } = req.query;

    if (!month || !year) {
      return res
        .status(400)
        .json({ error: "month and year query parameters are required" });
    }

    const result = await queries.getUserMetrics(userId, month, year);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
