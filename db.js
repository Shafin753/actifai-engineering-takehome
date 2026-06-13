const { Client } = require("pg");

const pgClient = new Client({
  host: "db",
  port: "5432",
  user: "user",
  password: "pass",
  database: "actifai",
});

module.exports = pgClient;
