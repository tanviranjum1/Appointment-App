const express = require("express");
const router = express.Router();
const studentsControllers = require("../controllers/students-controllers.js");
const protect = require("../middlewares/authMiddleware");
const { authorize } = protect;

router.route("/searchTeacher").post(protect, authorize("student"), studentsControllers.searchTeacher);

router
  .route("/getCoursesAndDepartments")
  .get(studentsControllers.getCoursesAndDepartments);

router
  .route("/appointments")
  .get(protect, studentsControllers.getAppointmentsOfStudent);

router.route("/createProfile").post(protect, authorize("admin", "student"), studentsControllers.createProfile);

module.exports = router;

