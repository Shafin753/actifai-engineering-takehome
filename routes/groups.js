const express = require("express");
const groupController = require("../controllers/groupController");

const router = express.Router();

router.get("/", groupController.getAllGroups);
router.get("/:groupId", groupController.getGroupById);
router.get("/:groupId/sales", groupController.getGroupSales);
router.get("/:groupId/metrics", groupController.getGroupMetrics);

module.exports = router;
