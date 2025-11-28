// routes/batch.routes.js
const express = require("express");
const router = express.Router();

const auth = require("../controllers/auth.controller").verifyToken;
const { allowRoles } = require("../middleware/role.middleware");
const batchController = require("../controllers/batch.controller");
const {createBatchValidator} = require("../validators/batch.validator");
const validate = require("../middleware/validate");
// ADMIN ONLY: create batch
router.post(
  "/create",
  auth,
  allowRoles("admin"),
  createBatchValidator,
  validate,
  batchController.createBatch
);

module.exports = router;
