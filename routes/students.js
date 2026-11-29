const express = require("express");
const router = express.Router();
const studentsControllers = require("../controllers/students-controllers.js");
const protect = require("../middlewares/authMiddleware");

router.use(protect);
router.route("/searchTeacher").post(studentsControllers.searchTeacher);

router
  .route("/getCoursesAndDepartments")
  .get(studentsControllers.getCoursesAndDepartments);

router
  .route("/updateTeacherAvailability/:av_id")
  .patch(protect, (req, res) => res.status(410).json({ message: "Book through the appointments endpoint instead" }));

router
  .route("/appointments")
  .get(protect, studentsControllers.getAppointmentsOfStudent);

router.route("/createProfile").post(protect, (req, res) => res.status(410).json({ message: "Student profiles are created during registration" }));

module.exports = router;
