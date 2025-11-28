// routes/trainer.routes.js
const express = require("express");
const router = express.Router();

const auth = require("../controllers/auth.controller").verifyToken;
const { allowRoles } = require("../middleware/role.middleware");
const trainerController = require("../controllers/trainer.controller");

// All trainer routes
router.use(auth, allowRoles("trainer"));

// Trainer dashboard summary
router.get("/dashboard", trainerController.getDashboard);

// Trainer → My batches
router.get("/batches", trainerController.getMyBatches);

// Trainer → Students in a specific batch
router.get("/batches/:batch_id/students", trainerController.getBatchStudents);

module.exports = router;
