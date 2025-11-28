// routes/admin.routes.js
const express = require("express");
const router = express.Router();

const auth = require("../controllers/auth.controller").verifyToken;
const { allowRoles } = require("../middleware/role.middleware");
const adminController = require("../controllers/admin.controller");

// All routes here require ADMIN
router.use(auth, allowRoles("admin"));

// Dashboard metrics
router.get("/dashboard", adminController.getDashboard);

// Students
router.get("/students", adminController.getStudents);
router.get("/students/:id", adminController.getStudentById);

// Trainers
router.get("/trainers", adminController.getTrainers);
router.get("/trainers/:id", adminController.getTrainerById);

// Activate / Deactivate any user (student or trainer)
router.patch("/users/:id/status", adminController.updateUserStatus);

module.exports = router;
