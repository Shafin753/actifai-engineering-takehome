const queries = require("../queries");

// Get all groups with member counts
exports.getAllGroups = async (req, res) => {
  try {
    const result = await queries.getGroups();
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Fetch a specific group and its members
exports.getGroupById = async (req, res) => {
  try {
    const { groupId } = req.params;
    const result = await queries.getGroupById(groupId);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Group not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get all sales made by members of a specific group
exports.getGroupSales = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { month, year } = req.query;

    const result = await queries.getGroupSales(groupId, month, year);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Get revenue metrics for an entire group
exports.getGroupMetrics = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { month, year } = req.query;

    if (!month || !year) {
      return res
        .status(400)
        .json({ error: "month and year query parameters are required" });
    }

    const result = await queries.getGroupMetrics(groupId, month, year);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Group not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
