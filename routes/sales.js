const express = require("express");
const salesController = require("../controllers/salesController");

const router = express.Router();

router.get("/", salesController.getAllSales);
router.get("/timeseries", salesController.getSalesTimeSeries);

module.exports = router;
