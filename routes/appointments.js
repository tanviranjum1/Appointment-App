const express = require("express");
const router = express.Router();
const appointmentsControllers = require("../controllers/appointments-controllers.js");
const protect = require("../middlewares/authMiddleware");
const { authorize } = protect;

router.get("/", protect, authorize("admin"), appointmentsControllers.getAppointments);

router.get("/:id", protect, appointmentsControllers.getAppointmentById);

router.post("/", protect, authorize("student"), appointmentsControllers.createAppointment);

router.patch("/:id", protect, authorize("teacher"), appointmentsControllers.updateAppointmentById);

router.delete("/:id", protect, authorize("admin"), appointmentsControllers.deleteAppointmentById);

module.exports = router;

