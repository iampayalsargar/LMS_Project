// controllers/adminCourse.controller.js
const db = require("../config/db");

module.exports = {

  /* ---------------------------------------------------
     ADMIN → Create Course
  --------------------------------------------------- */
  createCourse: (req, res) => {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).send({ message: "Course name required" });
    }

    const sql = `
      INSERT INTO courses (name, description, is_active, is_approved)
      VALUES (?, ?, 1, 1)
    `;

    db.query(sql, [name, description], (err, result) => {
      if (err) return res.status(500).send(err);

      return res.send({
        message: "Course created successfully",
        course_id: result.insertId
      });
    });
  },

  /* ---------------------------------------------------
     ADMIN → Get All Courses (search, filter, pagination)
  --------------------------------------------------- */
  getCourses: (req, res) => {
    const search = req.query.search || "";
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    let where = "WHERE 1=1";

    if (search) {
      where += ` AND (name LIKE '%${search}%' OR description LIKE '%${search}%')`;
    }

    const sql = `
      SELECT *
      FROM courses
      ${where}
      ORDER BY id DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const countSql = `
      SELECT COUNT(*) AS total
      FROM courses
      ${where}
    `;

    db.query(sql, (err, rows) => {
      if (err) return res.status(500).send(err);

      db.query(countSql, (err2, countRows) => {
        if (err2) return res.status(500).send(err2);

        return res.send({
          page,
          limit,
          total: countRows[0].total,
          courses: rows
        });
      });
    });
  },

  /* ---------------------------------------------------
     ADMIN → Get Course by ID
  --------------------------------------------------- */
  getCourseById: (req, res) => {
    const id = req.params.id;

    const sql = `SELECT * FROM courses WHERE id = ?`;

    db.query(sql, [id], (err, rows) => {
      if (err) return res.status(500).send(err);

      if (rows.length === 0) {
        return res.status(404).send({ message: "Course not found" });
      }

      return res.send(rows[0]);
    });
  },

  /* ---------------------------------------------------
     ADMIN → Update Course
  --------------------------------------------------- */
  updateCourse: (req, res) => {
    const id = req.params.id;
    const { name, description } = req.body;

    const sql = `
      UPDATE courses
      SET name = ?, description = ?
      WHERE id = ?
    `;

    db.query(sql, [name, description, id], (err) => {
      if (err) return res.status(500).send(err);

      return res.send({ message: "Course updated successfully" });
    });
  },

  /* ---------------------------------------------------
     ADMIN → Delete Course (soft delete)
  --------------------------------------------------- */
  deleteCourse: (req, res) => {
    const id = req.params.id;

    const sql = `UPDATE courses SET is_active = 0 WHERE id = ?`;

    db.query(sql, [id], (err) => {
      if (err) return res.status(500).send(err);

      return res.send({ message: "Course disabled" });
    });
  },

  /* ---------------------------------------------------
     ADMIN → Approve or Unapprove Course
  --------------------------------------------------- */
  approveCourse: (req, res) => {
    const id = req.params.id;
    const { is_approved } = req.body;

    if (typeof is_approved === "undefined") {
      return res.status(400).send({ message: "is_approved required (0 or 1)" });
    }

    const sql = `
      UPDATE courses
      SET is_approved = ?
      WHERE id = ?
    `;

    db.query(sql, [is_approved, id], (err) => {
      if (err) return res.status(500).send(err);

      return res.send({
        message: "Course approval updated",
        course_id: id,
        is_approved
      });
    });
  },

  /* ---------------------------------------------------
     ADMIN → Create Batch
  --------------------------------------------------- */
  createBatch: (req, res) => {
    const { title, start_date, end_date, course_id } = req.body;

    if (!title || !course_id) {
      return res.status(400).send({ message: "title and course_id required" });
    }

    const sql = `
      INSERT INTO batches (title, start_date, end_date, course_id, is_active)
      VALUES (?, ?, ?, ?, 1)
    `;

    db.query(sql, [title, start_date, end_date, course_id], (err, result) => {
      if (err) return res.status(500).send(err);

      return res.send({
        message: "Batch created successfully",
        batch_id: result.insertId
      });
    });
  },

  /* ---------------------------------------------------
     ADMIN → Get All Batches
  --------------------------------------------------- */
  getBatches: (req, res) => {
    const course_id = req.query.course_id || null;

    let sql = `
      SELECT b.*, c.name AS course_name
      FROM batches b
      JOIN courses c ON c.id = b.course_id
      WHERE b.is_active = 1
    `;

    if (course_id) sql += ` AND b.course_id = ${course_id}`;

    db.query(sql, (err, rows) => {
      if (err) return res.status(500).send(err);

      return res.send(rows);
    });
  },

  /* ---------------------------------------------------
     ADMIN → Get Batch by ID
  --------------------------------------------------- */
  getBatchById: (req, res) => {
    const id = req.params.id;

    const sql = `
      SELECT b.*, c.name AS course_name
      FROM batches b
      JOIN courses c ON c.id = b.course_id
      WHERE b.id = ?
    `;

    db.query(sql, [id], (err, rows) => {
      if (err) return res.status(500).send(err);

      if (rows.length === 0) {
        return res.status(404).send({ message: "Batch not found" });
      }

      return res.send(rows[0]);
    });
  },

  /* ---------------------------------------------------
     ADMIN → Update Batch
  --------------------------------------------------- */
  updateBatch: (req, res) => {
    const id = req.params.id;
    const { title, start_date, end_date } = req.body;

    const sql = `
      UPDATE batches
      SET title = ?, start_date = ?, end_date = ?
      WHERE id = ?
    `;

    db.query(sql, [title, start_date, end_date, id], (err) => {
      if (err) return res.status(500).send(err);

      return res.send({ message: "Batch updated successfully" });
    });
  },

  /* ---------------------------------------------------
     ADMIN → Delete Batch
  --------------------------------------------------- */
  deleteBatch: (req, res) => {
    const id = req.params.id;

    const sql = `UPDATE batches SET is_active = 0 WHERE id = ?`;

    db.query(sql, [id], (err) => {
      if (err) return res.status(500).send(err);

      return res.send({ message: "Batch disabled" });
    });
  }
};
