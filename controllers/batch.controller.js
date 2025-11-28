// controllers/batch.controller.js
const db = require("../config/db");

module.exports = {
  createBatch: (req, res) => {
    if (req.user.role !== "admin") {
      return res.send({ message: "Only admin can create batches" });
    }

    const title = req.body.title;
    const start_date = req.body.start_date || null;
    const end_date = req.body.end_date || null;
    const course_id = req.body.course_id;

    if (!title || !course_id) {
      return res.send({ message: "title and course_id required" });
    }

    const sql = `
      INSERT INTO batches (title, start_date, end_date, course_id, is_active)
      VALUES (?, ?, ?, ?, 1)
    `;

    db.query(sql, [title, start_date, end_date, course_id], (err, result) => {
      if (err) return res.send(err);

      return res.send({
        message: "Batch created successfully",
        batch_id: result.insertId,
        course_id
      });
    });
  }
};
