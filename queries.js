const pgClient = require("./db");

const getUsers = async () => {
  const query = `
    SELECT u.id, u.name, u.role, array_agg(ug.group_id) as group_ids
    FROM users u
    LEFT JOIN user_groups ug ON u.id = ug.user_id
    GROUP BY u.id
    ORDER BY u.id;
  `;
  return pgClient.query(query);
};

const getUserById = async (userId) => {
  const query = `
    SELECT u.id, u.name, u.role, array_agg(g.id) as group_ids, array_agg(g.name) as groups
    FROM users u
    LEFT JOIN user_groups ug ON u.id = ug.user_id
    LEFT JOIN groups g ON ug.group_id = g.id
    WHERE u.id = $1
    GROUP BY u.id;
  `;
  return pgClient.query(query, [userId]);
};

const getUserSales = async (userId, month, year) => {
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
  return pgClient.query(query, params);
};

const getUserMetrics = async (userId, month, year) => {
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
  return pgClient.query(query, [year, month, userId]);
};

const getGroups = async () => {
  const query = `
    SELECT g.id, g.name, COUNT(ug.user_id) as member_count
    FROM groups g
    LEFT JOIN user_groups ug ON g.id = ug.group_id
    GROUP BY g.id
    ORDER BY g.id;
  `;
  return pgClient.query(query);
};

const getGroupById = async (groupId) => {
  const query = `
    SELECT g.id, g.name, array_agg(u.id) as user_ids, array_agg(u.name) as user_names
    FROM groups g
    LEFT JOIN user_groups ug ON g.id = ug.group_id
    LEFT JOIN users u ON ug.user_id = u.id
    WHERE g.id = $1
    GROUP BY g.id;
  `;
  return pgClient.query(query, [groupId]);
};

const getGroupSales = async (groupId, month, year) => {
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
  return pgClient.query(query, params);
};

const getGroupMetrics = async (groupId, month, year) => {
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
  return pgClient.query(query, [year, month, groupId]);
};

const getAllSales = async (userId, month, year, limit, offset) => {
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

  return pgClient.query(query, params);
};

const getSalesTimeSeries = async (type, id, granularity, year) => {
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

  return pgClient.query(query, params);
};

const getDashboardSummary = async (month, year) => {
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

  return {
    ...userResult.rows[0],
    ...groupResult.rows[0],
    period:
      month && year ? `${year}-${String(month).padStart(2, "0")}` : "all_time",
  };
};

const getTopPerformers = async (type, limit, month, year) => {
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

  return pgClient.query(query, params);
};

module.exports = {
  getUsers,
  getUserById,
  getUserSales,
  getUserMetrics,
  getGroups,
  getGroupById,
  getGroupSales,
  getGroupMetrics,
  getAllSales,
  getSalesTimeSeries,
  getDashboardSummary,
  getTopPerformers,
};
