const express = require("express");
const userController = require("../controllers/userController");

const router = express.Router();

router.get("/", userController.getAllUsers);
router.get("/:userId", userController.getUserById);
router.get("/:userId/sales", userController.getUserSales);
router.get("/:userId/metrics", userController.getUserMetrics);

module.exports = router;
