const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors');

require('dotenv').config();

const indexRouter = require('./routes/auth.routes');
const courseRouter = require('./routes/course.routes');
const batchRouter = require('./routes/batch.routes');
const authRouter = require('./routes/auth.routes');
const enrollmentRoutes = require("./routes/enrollment.routes");
const videoRoutes = require("./routes/video.routes");
const profileRoutes = require("./routes/profile.routes");
const adminRoutes = require("./routes/admin.routes");
const trainerRoutes = require("./routes/trainer.routes");
const studentRoutes = require("./routes/student.routes");
const adminCourses = require("./routes/adminCourse.routes");

const app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(cors());

app.use('/', indexRouter);
app.use('/api/auth', authRouter);
app.use('/api/course', courseRouter);
app.use('/api/batch', batchRouter);
app.use("/api/enroll", enrollmentRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/trainer", trainerRoutes);
app.use("/api/student", studentRoutes);
app.use("/api/adminCourse", adminCourses);

module.exports = app;
