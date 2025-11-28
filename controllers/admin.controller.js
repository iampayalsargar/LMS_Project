// controllers/admin.controller.js
const db = require("../config/db");

module.exports = {
  /* ---------------------------------------------------
     DASHBOARD: simple metrics for admin
     GET /api/admin/dashboard
  --------------------------------------------------- */
  getDashboard: (req, res) => {
    const data = {};

    const q1 = `SELECT COUNT(*) AS total_students FROM users WHERE role='student'`;
    const q2 = `SELECT COUNT(*) AS total_trainers FROM users WHERE role='trainer'`;
    const q3 = `SELECT COUNT(*) AS total_courses FROM courses`;
    const q4 = `SELECT COUNT(*) AS total_batches FROM batches`;
    const q5 = `SELECT COUNT(*) AS active_students FROM users WHERE role='student' AND is_active=1`;
    const q6 = `SELECT COUNT(*) AS inactive_students FROM users WHERE role='student' AND is_active=0`;
    const q7 = `SELECT COUNT(*) AS total_enrollments FROM user_courses`;

    db.query(q1, (err1, r1) => {
      if (err1) return res.status(500).send(err1);
      data.total_students = r1[0].total_students;

      db.query(q2, (err2, r2) => {
        if (err2) return res.status(500).send(err2);
        data.total_trainers = r2[0].total_trainers;

        db.query(q3, (err3, r3) => {
          if (err3) return res.status(500).send(err3);
          data.total_courses = r3[0].total_courses;

          db.query(q4, (err4, r4) => {
            if (err4) return res.status(500).send(err4);
            data.total_batches = r4[0].total_batches;

            db.query(q5, (err5, r5) => {
              if (err5) return res.status(500).send(err5);
              data.active_students = r5[0].active_students;

              db.query(q6, (err6, r6) => {
                if (err6) return res.status(500).send(err6);
                data.inactive_students = r6[0].inactive_students;

                db.query(q7, (err7, r7) => {
                  if (err7) return res.status(500).send(err7);
                  data.total_enrollments = r7[0].total_enrollments;

                  return res.send(data);
                });
              });
            });
          });
        });
      });
    });
  },

  /* ---------------------------------------------------
     STUDENTS LIST
     GET /api/admin/students?search=&status=&page=&limit=
  --------------------------------------------------- */
  getStudents: (req, res) => {
    const search = req.query.search || "";
    const status = req.query.status || "all"; // active / inactive / all
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    let where = `WHERE role='student'`;

    if (search) {
      where += ` AND (name LIKE '%${search}%' OR email LIKE '%${search}%' OR phone LIKE '%${search}%')`;
    }

    if (status === "active") where += ` AND is_active=1`;
    if (status === "inactive") where += ` AND is_active=0`;

    const sql = `
      SELECT 
        u.id,
        u.name,
        u.email,
        u.phone,
        u.role,
        u.is_active,
        u.profile_pic,
        u.resume,
        u.created_at,
        (SELECT COUNT(*) FROM user_courses WHERE user_id = u.id) AS courses_assigned,
        (SELECT COUNT(*) FROM user_course_batch WHERE user_id = u.id) AS batches_assigned
      FROM users u
      ${where}
      ORDER BY u.id DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const countSql = `
      SELECT COUNT(*) AS total
      FROM users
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
          students: rows
        });
      });
    });
  },

  /* ---------------------------------------------------
     SINGLE STUDENT DETAIL
     GET /api/admin/students/:id
  --------------------------------------------------- */
  getStudentById: (req, res) => {
  const id = req.params.id;

  const userSql = `
    SELECT id, name, email, phone, role, is_active, profile_pic, resume, created_at
    FROM users
    WHERE id = ? AND role='student'
    LIMIT 1
  `;

  db.query(userSql, [id], (err, users) => {
    if (err) return res.status(500).send(err);
    if (users.length === 0) {
      return res.status(404).send({ message: "Student not found" });
    }

    const student = users[0];

    // Fetch courses
    const courseSql = `
      SELECT uc.course_id, c.name AS course_name
      FROM user_courses uc
      JOIN courses c ON c.id = uc.course_id
      WHERE uc.user_id = ?
    `;

    // ❗ FIXED: batches table uses "title", not "name"
    const batchSql = `
      SELECT 
        ucb.batch_id, 
        b.title AS batch_name, 
        ucb.course_id
      FROM user_course_batch ucb
      JOIN batches b ON b.id = ucb.batch_id
      WHERE ucb.user_id = ?
    `;

    db.query(courseSql, [id], (err2, courses) => {
      if (err2) return res.status(500).send(err2);

      db.query(batchSql, [id], (err3, batches) => {
        if (err3) return res.status(500).send(err3);

        return res.send({
          student,
          courses,
          batches
        });
      });
    });
  });
},

  /* ---------------------------------------------------
     TRAINERS LIST
     GET /api/admin/trainers?search=&status=&page=&limit=
  --------------------------------------------------- */
  getTrainers: (req, res) => {
    const search = req.query.search || "";
    const status = req.query.status || "all"; // active / inactive / all
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    let where = `WHERE role='trainer'`;

    if (search) {
      where += ` AND (name LIKE '%${search}%' OR email LIKE '%${search}%' OR phone LIKE '%${search}%')`;
    }

    if (status === "active") where += ` AND is_active=1`;
    if (status === "inactive") where += ` AND is_active=0`;

    const sql = `
      SELECT 
        u.id,
        u.name,
        u.email,
        u.phone,
        u.role,
        u.is_active,
        u.profile_pic,
        u.created_at,
        (SELECT COUNT(*) FROM user_course_batch WHERE user_id = u.id) AS batches_assigned
      FROM users u
      ${where}
      ORDER BY u.id DESC
      LIMIT ${limit} OFFSET ${offset}
    `;

    const countSql = `
      SELECT COUNT(*) AS total
      FROM users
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
          trainers: rows
        });
      });
    });
  },

  /* ---------------------------------------------------
     SINGLE TRAINER DETAIL
     GET /api/admin/trainers/:id
  --------------------------------------------------- */
  getTrainerById: (req, res) => {
    const id = req.params.id;

    const userSql = `
      SELECT id, name, email, phone, role, is_active, profile_pic, created_at
      FROM users
      WHERE id = ? AND role='trainer'
      LIMIT 1
    `;

    db.query(userSql, [id], (err, users) => {
      if (err) return res.status(500).send(err);
      if (users.length === 0) {
        return res.status(404).send({ message: "Trainer not found" });
      }

      const trainer = users[0];

      const batchSql = `
        SELECT ucb.batch_id, b.title AS batch_name, ucb.course_id, c.name AS course_name
        FROM user_course_batch ucb
        JOIN batches b ON b.id = ucb.batch_id
        JOIN courses c ON c.id = ucb.course_id
        WHERE ucb.user_id = ?
      `;

      db.query(batchSql, [id], (err2, batches) => {
        if (err2) return res.status(500).send(err2);

        return res.send({
          trainer,
          batches
        });
      });
    });
  },

  /* ---------------------------------------------------
     UPDATE USER STATUS (activate/deactivate)
     PATCH /api/admin/users/:id/status
     body: { is_active: 1 or 0 }
  --------------------------------------------------- */
  updateUserStatus: (req, res) => {
    const id = req.params.id;
    const { is_active } = req.body;

    if (typeof is_active === "undefined") {
      return res.status(400).send({ message: "is_active required (0 or 1)" });
    }

    const sql = `UPDATE users SET is_active = ? WHERE id = ?`;

    db.query(sql, [is_active, id], (err, result) => {
      if (err) return res.status(500).send(err);

      if (result.affectedRows === 0) {
        return res.status(404).send({ message: "User not found" });
      }

      return res.send({
        message: "User status updated",
        user_id: id,
        is_active
      });
    });
  }
};
