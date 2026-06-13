const express = require("express");
const salesController = require("../controllers/salesController");

const router = express.Router();

router.get("/summary", salesController.getDashboardSummary);
router.get("/top-performers", salesController.getTopPerformers);

module.exports = router;
