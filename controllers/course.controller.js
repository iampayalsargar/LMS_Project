// controllers/course.controller.js
const db = require("../config/db");

module.exports = {

  // ADMIN: CREATE COURSE
  createCourse: (req, res) => {
    if (req.user.role !== "admin") {
      return res.send({ message: "Only admin can create course" });
    }

    const name = req.body.name;
    const description = req.body.description || "";

    if (!name) {
      return res.send({ message: "Course name required" });
    }

    const sql = `
      INSERT INTO courses (name, description, is_approved, is_active)
      VALUES (?, ?, 1, 1)
    `;

    db.query(sql, [name, description], (err, result) => {
      if (err) return res.send(err);

      return res.send({
        message: "Course created by admin",
        course_id: result.insertId
      });
    });
  },

  // GET COURSES (role-based)
  getCourses: (req, res) => {
    const userId = req.user.id;
    const role = req.user.role;

    let sql = "";
    let params = [];

    if (role === "admin") {
      sql = `SELECT * FROM courses`;
    } else if (role === "trainer") {
      sql = `
        SELECT c.*
        FROM courses c
        JOIN user_courses uc ON uc.course_id = c.id
        WHERE uc.user_id = ? AND uc.role_in_course = 'trainer'
      `;
      params = [userId];
    } else {
      sql = `
        SELECT * FROM courses
        WHERE is_approved = 1 AND is_active = 1
      `;
    }

    db.query(sql, params, (err, rows) => {
      if (err) return res.send(err);
      return res.send(rows);
    });
  },

  // GET COURSE BY ID (role-based)
  getCourseById: (req, res) => {
    const id = req.params.id;
    const userId = req.user.id;
    const role = req.user.role;

    let sql = "";
    let params = [];

    if (role === "admin") {
      sql = `SELECT * FROM courses WHERE id = ?`;
      params = [id];
    } else if (role === "trainer") {
      sql = `
        SELECT c.*
        FROM courses c
        JOIN user_courses uc ON uc.course_id = c.id
        WHERE c.id = ? AND uc.user_id = ? AND uc.role_in_course = 'trainer'
      `;
      params = [id, userId];
    } else {
      sql = `
        SELECT *
        FROM courses
        WHERE id = ? AND is_approved = 1 AND is_active = 1
      `;
      params = [id];
    }

    db.query(sql, params, (err, rows) => {
      if (err) return res.send(err);
      if (rows.length === 0) {
        return res.send({ message: "Course not found or access denied" });
      }
      return res.send(rows[0]);
    });
  },

  // Admin Update Course
  updateCourse: (req, res) => {
    if (req.user.role !== "admin") {
      return res.send({ message: "Only admin can update course" });
    }

    const id = req.params.id;
    const { name, description } = req.body;

    const sql = `
      UPDATE courses
      SET name = ?, description = ?
      WHERE id = ?
    `;

    db.query(sql, [name, description, id], (err) => {
      if (err) return res.send(err);
      return res.send({ message: "Course updated" });
    });
  },

  // Admin Disable Course
  deleteCourse: (req, res) => {
    if (req.user.role !== "admin") {
      return res.send({ message: "Only admin can disable course" });
    }

    const id = req.params.id;
    const sql = `UPDATE courses SET is_active = 0 WHERE id = ?`;

    db.query(sql, [id], (err) => {
      if (err) return res.send(err);
      return res.send({ message: "Course disabled" });
    });
  },

  // PUBLIC COURSE LIST
  getPublicCourses: (req, res) => {
    const sql = `
      SELECT id, name, description, is_active
      FROM courses
      WHERE is_active = 1 AND is_approved = 1
    `;

    db.query(sql, (err, rows) => {
      if (err) return res.status(500).json(err);
      return res.json(rows);
    });
  }
};
