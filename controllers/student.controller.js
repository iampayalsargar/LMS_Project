// controllers/student.controller.js
const db = require("../config/db");

module.exports = {
  // Student Dashboard
  getDashboard: (req, res) => {
    const student_id = req.user.id;
    const data = {};

    const q1 = `
      SELECT COUNT(*) AS total_courses
      FROM user_courses
      WHERE user_id = ? AND role_in_course = 'student'
    `;

    const q2 = `
      SELECT COUNT(*) AS total_batches
      FROM user_course_batch
      WHERE user_id = ?
    `;

    const q3 = `
      SELECT COUNT(*) AS total_videos
      FROM videos v
      WHERE 
        v.is_default = 1
        OR (v.course_id, v.batch_id) IN (
          SELECT course_id, batch_id
          FROM user_course_batch
          WHERE user_id = ?
        )
    `;

    db.query(q1, [student_id], (err1, r1) => {
      if (err1) return res.status(500).send(err1);
      data.total_courses = r1[0].total_courses;

      db.query(q2, [student_id], (err2, r2) => {
        if (err2) return res.status(500).send(err2);
        data.total_batches = r2[0].total_batches;

        db.query(q3, [student_id], (err3, r3) => {
          if (err3) return res.status(500).send(err3);
          data.total_videos = r3[0].total_videos;

          return res.send(data);
        });
      });
    });
  },

  // Student → My Courses
  getMyCourses: (req, res) => {
    const student_id = req.user.id;

    const sql = `
      SELECT c.id, c.name, c.description
      FROM user_courses uc
      JOIN courses c ON c.id = uc.course_id
      WHERE uc.user_id = ? AND uc.role_in_course = 'student'
    `;

    db.query(sql, [student_id], (err, rows) => {
      if (err) return res.status(500).send(err);

      return res.send({
        total: rows.length,
        courses: rows
      });
    });
  },

  // Student → My Batch (first assigned)
  getMyBatch: (req, res) => {
    const student_id = req.user.id;

    const sql = `
      SELECT 
        ucb.batch_id,
        ucb.course_id,
        b.title AS batch_title,
        b.start_date,
        b.end_date,
        c.name AS course_name
      FROM user_course_batch ucb
      JOIN batches b ON b.id = ucb.batch_id
      JOIN courses c ON c.id = ucb.course_id
      WHERE ucb.user_id = ?
      ORDER BY ucb.batch_id DESC
      LIMIT 1
    `;

    db.query(sql, [student_id], (err, rows) => {
      if (err) return res.status(500).send(err);

      if (rows.length === 0) {
        return res.send({ assigned: false });
      }

      return res.send({
        assigned: true,
        batch: rows[0]
      });
    });
  },

  // Student → My Trainer (first batch’s trainer)
  getMyTrainer: (req, res) => {
    const student_id = req.user.id;

    const sql = `
      SELECT t.id, t.name, t.email, t.phone, t.profile_pic
      FROM user_course_batch ucb_student
      JOIN user_course_batch ucb_trainer
        ON ucb_student.course_id = ucb_trainer.course_id
       AND ucb_student.batch_id = ucb_trainer.batch_id
      JOIN users t ON t.id = ucb_trainer.user_id
      WHERE ucb_student.user_id = ?
        AND t.role = 'trainer'
      LIMIT 1
    `;

    db.query(sql, [student_id], (err, rows) => {
      if (err) return res.status(500).send(err);

      if (rows.length === 0) {
        return res.send({ message: "No trainer assigned yet" });
      }

      return res.send({
        trainer: rows[0]
      });
    });
  }
};
