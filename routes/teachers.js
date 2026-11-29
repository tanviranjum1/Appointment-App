const express = require("express");
const teachersControllers = require("../controllers/teachers-controllers");
const protect = require("../middlewares/authMiddleware");
const router = express.Router();

router.use(protect, (req, res, next) => req.user.role === "teacher" ? next() : res.status(403).json({ message: "Teacher access required" }));

router.route("/profile/me").get( teachersControllers.getMyProfile);

router
  .route("/profile/availability")
  .put(teachersControllers.addAvailability);

router.route("/profile/course").put(teachersControllers.addCourse);

router
  .route("/profile/course/:c_id")
  .delete(teachersControllers.deleteCourse);

router
  .route("/profile/availability/:av_id")
  .delete(teachersControllers.deleteAvailability);

router
  .route("/appointments")
  .post(teachersControllers.getAppointmentRequestsForLoggedInTeacher);

module.exports = router;
