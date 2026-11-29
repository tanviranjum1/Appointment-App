const express = require("express");
const router = express.Router();
const protect = require("../middlewares/authMiddleware");
const c = require("../controllers/appointments-controllers");
router.use(protect);
router.get("/", c.getAppointments);
router.get("/:id", c.getAppointmentById);
router.get("/:id/reschedule-slots", c.getRescheduleSlots);
router.patch("/:id/reschedule", c.rescheduleAppointment);
router.patch("/:id/notes", c.updateNotes);
router.post("/", c.createAppointment);
router.patch("/:id", c.updateAppointmentById);
// Preserve history rather than allowing hard deletion.
router.delete("/:id", (req, res) => res.status(405).json({ message: "Cancel an appointment instead of deleting its history" }));
module.exports = router;
