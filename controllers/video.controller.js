// controllers/video.controller.js
const db = require("../config/db");
const fs = require("fs");
const path = require("path");

module.exports = {

    // ============================================
    // 1. DEFAULT VIDEO UPLOAD (Admin only)
    // ============================================
    uploadDefaultVideo: async (req, res) => {
        try {
            const videoFile = req.files?.video?.[0];
            const thumbFile = req.files?.thumbnail?.[0];
            const { name, description } = req.body;
            const uploaded_by = req.user.id;

            if (!videoFile) return res.send({ message: "Video file is required" });
            if (!name) return res.send({ message: "name is required" });

            const videoUrl = "/uploads/videos/" + path.basename(videoFile.path);
            let thumbnailUrl = null;

            if (thumbFile) {thumbnailUrl = "/uploads/videos/" + path.basename(thumbFile.path);
}

            const sql = `
                INSERT INTO videos 
                    (name, url, thumbnail, description, is_default, uploaded_by)
                VALUES (?, ?, ?, ?, 1, ?)
            `;

            db.query(
                sql,
                [name, videoUrl, thumbnailUrl, description || "", uploaded_by],
                (err, result) => {
                    if (err) return res.send(err);

                    return res.send({
                        message: "Default video uploaded successfully",
                        video_id: result.insertId,
                        url: videoUrl,
                        thumbnail: thumbnailUrl
                    });
                }
            );
        } catch (err) {
            console.log("Default video upload error:", err);
            return res.send({ message: "Internal server error" });
        }
    },

    // ============================================
    // 2. GET ALL DEFAULT VIDEOS
    // ============================================
    getDefaultVideos: (req, res) => {
        const sql = `SELECT * FROM videos WHERE is_default = 1`;

        db.query(sql, (err, rows) => {
            if (err) return res.send(err);
            return res.send(rows);
        });
    },

    // ============================================
    // 3. STUDENT VIDEOS
    // ============================================
    getStudentVideos: (req, res) => {
        const user_id = req.user.id;

        const checkSql = `
            SELECT * FROM user_course_batch
            WHERE user_id = ?
        `;

        db.query(checkSql, [user_id], (err, rows) => {
            if (err) return res.send(err);

            if (rows.length === 0) {
                const defaultSql = `SELECT * FROM videos WHERE is_default = 1`;

                return db.query(defaultSql, (err2, vids) => {
                    if (err2) return res.send(err2);

                    return res.send({
                        assigned: false,
                        videos: vids
                    });
                });
            }

            const course_id = rows[0].course_id;
            const batch_id = rows[0].batch_id;

            const fullSql = `
                SELECT * FROM videos
                WHERE 
                    is_default = 1
                    OR (course_id = ? AND batch_id = ?)
            `;

            db.query(fullSql, [course_id, batch_id], (err3, vids) => {
                if (err3) return res.send(err3);

                return res.send({
                    assigned: true,
                    course_id,
                    batch_id,
                    videos: vids
                });
            });
        });
    },

    // ============================================
    // 4. UPLOAD COURSE + BATCH VIDEO
    // ============================================
    uploadCourseVideo: (req, res) => {

        const videoFile = req.files?.video?.[0];
        const thumbFile = req.files?.thumbnail?.[0];
        const { name, description, course_id, batch_id } = req.body;
        const uploaded_by = req.user.id;

        if (!videoFile) return res.send({ message: "Video file is required" });
        if (!name || !course_id || !batch_id) {
            return res.send({ message: "name, course_id and batch_id are required" });
        }

        const batchSql = `
            SELECT * FROM batches
            WHERE id = ? AND course_id = ? AND is_active = 1
        `;

        db.query(batchSql, [batch_id, course_id], (err, rows) => {
            if (err) return res.send(err);

            if (rows.length === 0) {
                fs.unlink(videoFile.path, () => {});
                if (thumbFile) fs.unlink(thumbFile.path, () => {});
                return res.send({ message: "Invalid batch for this course" });
            }

            const videoUrl = "/uploads/videos/" + path.basename(videoFile.path);
            let thumbUrl = null;

            if (thumbFile) {thumbnailUrl = "/uploads/videos/" + path.basename(thumbFile.path);
}

            const insertSql = `
                INSERT INTO videos 
                    (name, url, thumbnail, description, course_id, batch_id, uploaded_by)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `;

            db.query(
                insertSql,
                [name, videoUrl, thumbUrl, description || "", course_id, batch_id, uploaded_by],
                (err2, result) => {
                    if (err2) return res.send(err2);

                    return res.send({
                        message: "Video uploaded",
                        video_id: result.insertId,
                        course_id,
                        batch_id,
                        url: videoUrl,
                        thumbnail: thumbUrl
                    });
                }
            );
        });
    },

    // ============================================
    // 1. ADMIN: GET ALL VIDEOS
    // ============================================
    getAllVideosAdmin: (req, res) => {
        const sql = `
            SELECT v.*, u.name as uploaded_by_name
            FROM videos v
            LEFT JOIN users u ON v.uploaded_by = u.id
            ORDER BY v.id DESC
        `;

        db.query(sql, (err, rows) => {
            if (err) return res.send(err);

            return res.send({
                total: rows.length,
                videos: rows
            });
        });
    },

    // ============================================
    // 2. TRAINER: GET THEIR COURSE + BATCH VIDEOS
    // ============================================
    getTrainerVideos: (req, res) => {
        const trainer_id = req.user.id;

        const sql = `
            SELECT * FROM user_course_batch
            WHERE user_id = ?
        `;

        db.query(sql, [trainer_id], (err, rows) => {
            if (err) return res.send(err);

            if (rows.length === 0) {
                return res.send({
                    assigned: false,
                    videos: []
                });
            }

            const course_id = rows[0].course_id;
            const batch_id = rows[0].batch_id;

            const videoSql = `
                SELECT * FROM videos
                WHERE 
                    (course_id = ? AND batch_id = ?)
                    OR uploaded_by = ?
                ORDER BY id DESC
            `;

            db.query(videoSql, [course_id, batch_id, trainer_id], (err2, vids) => {
                if (err2) return res.send(err2);

                return res.send({
                    assigned: true,
                    course_id,
                    batch_id,
                    videos: vids
                });
            });
        });
    },

    // ============================================
    // 3. COURSE VIDEOS
    // ============================================
    getVideosByCourse: (req, res) => {
        const course_id = req.params.course_id;

        const sql = `
            SELECT * FROM videos
            WHERE course_id = ?
            ORDER BY id DESC
        `;

        db.query(sql, [course_id], (err, rows) => {
            if (err) return res.send(err);

            return res.send({
                course_id,
                total: rows.length,
                videos: rows
            });
        });
    },

    // ============================================
    // 4. BATCH VIDEOS
    // ============================================
    getVideosByBatch: (req, res) => {
        const batch_id = req.params.batch_id;

        const sql = `
            SELECT * FROM videos
            WHERE batch_id = ?
            ORDER BY id DESC
        `;

        db.query(sql, [batch_id], (err, rows) => {
            if (err) return res.send(err);

            return res.send({
                batch_id,
                total: rows.length,
                videos: rows
            });
        });
    },

    // ============================================
    // 6. SEARCH VIDEOS
    // ============================================
    searchVideos: (req, res) => {
        const key = req.query.key;

        if (!key) {
            return res.send({ message: "Search key required" });
        }

        const sql = `
            SELECT * FROM videos
            WHERE 
                name LIKE ? 
                OR description LIKE ?
            ORDER BY id DESC
        `;

        const value = "%" + key + "%";

        db.query(sql, [value, value], (err, rows) => {
            if (err) return res.send(err);

            return res.send({
                search: key,
                results: rows.length,
                videos: rows
            });
        });
    },

    // ============================================
    // 5. GET VIDEO BY ID
    // ============================================
    getVideoById: (req, res) => {
        const video_id = req.params.video_id;
        const role = req.user.role;
        const user_id = req.user.id;

        const sql = `SELECT * FROM videos WHERE id = ?`;

        db.query(sql, [video_id], (err, rows) => {
            if (err) return res.send(err);
            if (rows.length === 0) return res.send({ message: "Video not found" });

            const video = rows[0];

            if (role === "admin") return res.send(video);

            if (role === "student") {
                const sSql = `
                    SELECT * FROM user_course_batch
                    WHERE user_id = ?
                `;

                return db.query(sSql, [user_id], (err2, sRows) => {
                    if (err2) return res.send(err2);

                    if (sRows.length === 0) {
                        if (video.is_default === 1) return res.send(video);
                        return res.send({ message: "Access denied" });
                    }

                    const studentCourse = sRows[0].course_id;
                    const studentBatch = sRows[0].batch_id;

                    if (
                        video.is_default === 1 ||
                        (video.course_id == studentCourse && video.batch_id == studentBatch)
                    ) {
                        return res.send(video);
                    }

                    return res.send({ message: "Access denied" });
                });
            }

            if (role === "trainer") {
                const tSql = `
                    SELECT * FROM user_course_batch
                    WHERE user_id = ?
                `;

                return db.query(tSql, [user_id], (err3, tRows) => {
                    if (err3) return res.send(err3);

                    if (tRows.length === 0) return res.send({ message: "Access denied" });

                    const trainerCourse = tRows[0].course_id;
                    const trainerBatch = tRows[0].batch_id;

                    if (
                        (video.course_id == trainerCourse && video.batch_id == trainerBatch) ||
                        video.uploaded_by == user_id
                    ) {
                        return res.send(video);
                    }

                    return res.send({ message: "Access denied" });
                });
            }
        });
    },

    // ============================================
    // DELETE VIDEO
    // ============================================
    deleteVideo: (req, res) => {

        const video_id = req.params.video_id;
        const role = req.user.role;
        const user_id = req.user.id;

        const sql = `SELECT * FROM videos WHERE id = ?`;

        db.query(sql, [video_id], (err, rows) => {
            if (err) return res.send(err);

            if (rows.length === 0) return res.send({ message: "Video not found" });

            const video = rows[0];

            if (role === "trainer" && video.uploaded_by != user_id) {
                return res.send({ message: "Access denied" });
            }

            const delSql = `DELETE FROM videos WHERE id = ?`;

            db.query(delSql, [video_id], (err2) => {
                if (err2) return res.send(err2);

                const filePath = "." + video.url;
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }

                if (video.thumbnail) {
                    const thumbPath = "." + video.thumbnail;
                    if (fs.existsSync(thumbPath)) {
                        fs.unlinkSync(thumbPath);
                    }
                }

                return res.send({
                    message: "Video deleted successfully",
                    video_id
                });
            });
        });
    },

    // ============================================
    // EDIT VIDEO
    // ============================================
    editVideo: (req, res) => {

        const video_id = req.params.video_id;
        const role = req.user.role;
        const user_id = req.user.id;

        const { name, description, course_id, batch_id } = req.body;

        const sql = `SELECT * FROM videos WHERE id = ?`;

        db.query(sql, [video_id], (err, rows) => {

            if (err) return res.send(err);
            if (rows.length === 0) return res.send({ message: "Video not found" });

            const video = rows[0];

            if (role === "trainer" && video.uploaded_by != user_id) {
                return res.send({ message: "Access denied" });
            }

            if (role === "trainer" && (course_id || batch_id)) {
                return res.send({
                    message: "Trainer cannot change course_id or batch_id"
                });
            }

            const updateSql = `
                UPDATE videos SET 
                    name = ?,
                    description = ?,
                    course_id = COALESCE(?, course_id),
                    batch_id = COALESCE(?, batch_id)
                WHERE id = ?
            `;

            db.query(updateSql,
                [name || video.name,
                description || video.description,
                course_id || null,
                batch_id || null,
                video_id],
                (err2) => {
                    if (err2) return res.send(err2);

                    return res.send({
                        message: "Video updated successfully",
                        video_id
                    });
                }
            );
        });
    }

};
