const express = require("express");
const teachersControllers = require("../controllers/teachers-controllers");
const protect = require("../middlewares/authMiddleware");
const { authorize } = protect;
const router = express.Router();
const teacherOnly = [protect, authorize("teacher")];

router.route("/profile/me").get(...teacherOnly, teachersControllers.getMyProfile);

router
  .route("/profile/availability")
  .put(...teacherOnly, teachersControllers.addAvailability);

router.route("/profile/course").put(...teacherOnly, teachersControllers.addCourse);

router
  .route("/profile/course/:c_id")
  .delete(...teacherOnly, teachersControllers.deleteCourse);

router
  .route("/profile/availability/:av_id")
  .delete(...teacherOnly, teachersControllers.deleteAvailability);

router
  .route("/appointments")
  .post(...teacherOnly, teachersControllers.getAppointmentRequestsForLoggedInTeacher);

// Calendar availability routes
router
  .route("/calendar/availability")
  .post(...teacherOnly, teachersControllers.addCalendarAvailability);

router
  .route("/calendar/availability/:slotId")
  .delete(...teacherOnly, teachersControllers.deleteCalendarAvailability);

module.exports = router;

