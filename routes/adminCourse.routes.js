// routes/adminCourse.routes.js
const express = require("express");
const router = express.Router();

const auth = require("../controllers/auth.controller").verifyToken;
const { allowRoles } = require("../middleware/role.middleware");
const adminCourse = require("../controllers/adminCourse.controller");

router.use(auth, allowRoles("admin"));

// COURSE CRUD
router.post("/course", adminCourse.createCourse);
router.get("/course", adminCourse.getCourses);
router.get("/course/:id", adminCourse.getCourseById);
router.patch("/course/:id", adminCourse.updateCourse);
router.delete("/course/:id", adminCourse.deleteCourse);
router.patch("/course/:id/approve", adminCourse.approveCourse);

// BATCH CRUD
router.post("/batch", adminCourse.createBatch);
router.get("/batch", adminCourse.getBatches);
router.get("/batch/:id", adminCourse.getBatchById);
router.patch("/batch/:id", adminCourse.updateBatch);
router.delete("/batch/:id", adminCourse.deleteBatch);

module.exports = router;
