// controllers/enrollment.controller.js
const db = require("../config/db");
const nodemailer = require("nodemailer");

module.exports = {

    /* -----------------------------------------------------------
   🆕 ADMIN: Assign student to Course + Batch (SAFE + NO DUPLICATES)
----------------------------------------------------------- */
assignStudentCourseBatch: (req, res) => {
    const { student_id, course_id, batch_id } = req.body;

    if (!student_id || !course_id || !batch_id) {
        return res.send({ message: "student_id, course_id and batch_id are required" });
    }

    // STEP 1: Validate student
    const studentSql = `
        SELECT * FROM users
        WHERE id = ? AND role = 'student' AND is_active = 1
    `;

    db.query(studentSql, [student_id], (err1, users) => {
        if (err1) return res.send(err1);
        if (users.length === 0) return res.send({ message: "Invalid student" });

        // STEP 2: Validate course
        const courseSql = `
            SELECT * FROM courses
            WHERE id = ? AND is_active = 1 AND is_approved = 1
        `;

        db.query(courseSql, [course_id], (err2, courses) => {
            if (err2) return res.send(err2);
            if (courses.length === 0) return res.send({ message: "Invalid or unapproved course" });

            // STEP 3: Validate batch belongs to course
            const batchSql = `
                SELECT * FROM batches
                WHERE id = ? AND course_id = ? AND is_active = 1
            `;

            db.query(batchSql, [batch_id, course_id], (err3, batches) => {
                if (err3) return res.send(err3);
                if (batches.length === 0) return res.send({ message: "Batch does not belong to this course" });

                /* -----------------------------------------------
                   STEP 4: Check duplicate BEFORE INSERT
                ----------------------------------------------- */
                const checkSql = `
                    SELECT * FROM user_course_batch
                    WHERE user_id = ? AND course_id = ? AND batch_id = ?
                `;

                db.query(checkSql, [student_id, course_id, batch_id], (errCheck, rows) => {
                    if (errCheck) return res.send(errCheck);

                    if (rows.length > 0) {
                        return res.send({
                            message: "Student already assigned to this course and batch",
                            student_id,
                            course_id,
                            batch_id
                        });
                    }

                    // STEP 5: Assign student → course
                    const courseInsertSql = `
                        INSERT INTO user_courses (user_id, course_id, role_in_course)
                        VALUES (?, ?, 'student')
                    `;

                    db.query(courseInsertSql, [student_id, course_id], (err4) => {
                        if (err4 && err4.code !== "ER_DUP_ENTRY") return res.send(err4);

                        // STEP 6: Assign student → batch
                        const batchInsertSql = `
                            INSERT INTO user_course_batch (user_id, course_id, batch_id)
                            VALUES (?, ?, ?)
                        `;

                        db.query(batchInsertSql, [student_id, course_id, batch_id], (err5) => {
                            if (err5 && err5.code !== "ER_DUP_ENTRY") return res.send(err5);

                            return res.send({
                                message: "Student assigned to course + batch successfully",
                                student_id,
                                course_id,
                                batch_id
                            });
                        });
                    });
                });
            });
        });
    });
},


    /* -----------------------------------------------------------
   🆕 ADMIN: Assign Trainer to Course + Batch (SAFE + NO DUPLICATES)
----------------------------------------------------------- */
assignTrainerCourseBatch: (req, res) => {
    const { trainer_id, course_id, batch_id } = req.body;

    if (!trainer_id || !course_id || !batch_id) {
        return res.send({ message: "trainer_id, course_id and batch_id required" });
    }

    // STEP 1: Validate trainer
    const trainerSql = `
        SELECT * FROM users
        WHERE id = ? AND role = 'trainer' AND is_active = 1
    `;

    db.query(trainerSql, [trainer_id], (err, trainers) => {
        if (err) return res.send(err);
        if (trainers.length === 0) return res.send({ message: "Invalid trainer" });

        // STEP 2: Validate batch belongs to course
        const batchSql = `
            SELECT * FROM batches
            WHERE id = ? AND course_id = ? AND is_active = 1
        `;

        db.query(batchSql, [batch_id, course_id], (err2, batches) => {
            if (err2) return res.send(err2);
            if (batches.length === 0) return res.send({ message: "Batch does not belong to this course" });

            /* -----------------------------------------------
               STEP 3: Check duplicate BEFORE INSERT
            ----------------------------------------------- */
            const checkSql = `
                SELECT * FROM user_course_batch
                WHERE user_id = ? AND course_id = ? AND batch_id = ?
            `;

            db.query(checkSql, [trainer_id, course_id, batch_id], (errCheck, rows) => {
                if (errCheck) return res.send(errCheck);

                if (rows.length > 0) {
                    return res.send({
                        message: "Trainer already assigned to this course and batch",
                        trainer_id,
                        course_id,
                        batch_id
                    });
                }

                // STEP 4: Assign trainer → course
                const courseInsertSql = `
                    INSERT INTO user_courses (user_id, course_id, role_in_course)
                    VALUES (?, ?, 'trainer')
                `;

                db.query(courseInsertSql, [trainer_id, course_id], (err4) => {
                    if (err4 && err4.code !== "ER_DUP_ENTRY") return res.send(err4);

                    // STEP 5: Assign trainer → batch
                    const batchInsertSql = `
                        INSERT INTO user_course_batch (user_id, course_id, batch_id)
                        VALUES (?, ?, ?)
                    `;

                    db.query(batchInsertSql, [trainer_id, course_id, batch_id], (err5) => {
                        if (err5 && err5.code !== "ER_DUP_ENTRY") return res.send(err5);

                        return res.send({
                            message: "Trainer assigned to course + batch successfully",
                            trainer_id,
                            course_id,
                            batch_id
                        });
                    });
                });
            });
        });
    });
},


    /* -----------------------------------------------------------
       STUDENT: Enrollment Request → Email Admin
       ----------------------------------------------------------- */
    enrollmentRequest: (req, res) => {
        const student_id = req.user.id;
        const student_email = req.user.email;
        const student_name = req.user.name;
        const batch_id = req.body.batch_id;
        const { course_id } = req.body;

        if (!course_id) {
            return res.status(400).json({ message: "course_id required" });
        }

        const sql = `SELECT name FROM courses WHERE id = ?`;
        db.query(sql, [course_id], (err, result) => {
            if (err) return res.status(500).json(err);

            if (result.length === 0) {
                return res.status(404).json({ message: "Course not found" });
            }

            const courseName = result[0].name;

            const transporter = nodemailer.createTransport({
                service: "gmail",
                auth: {
                    user: process.env.ADMIN_EMAIL,
                    pass: process.env.ADMIN_PASS
                },
                tls: { rejectUnauthorized: false }
            });

            const mailOptions = {
                from: student_email,
                to: process.env.ADMIN_EMAIL,
                subject: `Enrollment Request: ${student_name}`,
                html: `
                    <h3>New Enrollment Request</h3>
                    <p><b>Name:</b> ${student_name}</p>
                    <p><b>Email:</b> ${student_email}</p>
                    <p><b>ID:</b> ${student_id}</p>
                    <p><b>Course Requested:</b> ${courseName}</p>

                    <hr>
                    <h4>ADMIN ACTIONS:</h4>
                    <pre>
POST /enroll/student-assign
{
  "user_id": ${student_id},
  "course_id": ${course_id},
  "batch": "Assign Available Batch"
}
                    </pre>
                `
            };

            transporter.sendMail(mailOptions, (err) => {
                if (err) {
                    console.log("Email Error:", err);
                    return res.status(500).json({ message: "Email sending failed" });
                }

                return res.json({
                    message: "Enrollment request sent to admin",
                    course_id,
                    course: courseName
                });
            });
        });
    }
};
