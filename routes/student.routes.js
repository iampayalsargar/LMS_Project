// routes/student.routes.js
const express = require("express");
const router = express.Router();

const auth = require("../controllers/auth.controller").verifyToken;
const { allowRoles } = require("../middleware/role.middleware");
const studentController = require("../controllers/student.controller");

// All student routes
router.use(auth, allowRoles("student"));

// Dashboard
router.get("/dashboard", studentController.getDashboard);

// My courses
router.get("/courses", studentController.getMyCourses);

// My batch
router.get("/batch", studentController.getMyBatch);

// My trainer
router.get("/my-trainer", studentController.getMyTrainer);

module.exports = router;
