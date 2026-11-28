const Appointment = require("../model/Appointment.js");
const Teacher = require("../model/Teacher.js");

const asyncHandler = require("express-async-handler");

const getAppointments = asyncHandler(async (req, res) => {
  try {
    const appointments = await Appointment.find();
    res.json(appointments);
  } catch (err) {
    res.status(500).send("Server Error");
  }
});

const getAppointmentById = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    res.status(404);
    throw new Error("Appointment not found");
  }
  if (req.user.role !== "admin" && appointment.studentUserId.toString() !== req.user.id && appointment.teacherUserId.toString() !== req.user.id) {
    res.status(403);
    throw new Error("Forbidden");
  }
  res.json(appointment);
});

const deleteAppointmentById = asyncHandler(async (req, res) => {
  Appointment.findByIdAndRemove(req.params.id)
    .then((appointment) =>
      res.json({ mgs: "Appointment remove successful!" + appointment })
    )
    .catch((err) => res.status(404).json({ error: "appointment not found" }));
});

const updateAppointmentById = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!["Approved", "Rejected"].includes(status)) {
    res.status(400);
    throw new Error("Invalid appointment status");
  }
  const appointment = await Appointment.findOne({ _id: req.params.id, teacherUserId: req.user.id, status: "Submitted" });
  if (!appointment) {
    res.status(404);
    throw new Error("Pending appointment not found");
  }
  appointment.status = status;
  const savedAppointment = await appointment.save();
  if (status === "Rejected" && appointment.availabilitySlotId) {
    await Teacher.updateOne(
      { userId: appointment.teacherUserId, "availability._id": appointment.availabilitySlotId },
      { $set: { "availability.$.isBooked": false } }
    );
  }
  res.status(200).json(savedAppointment);
});

const createAppointment = asyncHandler(async (req, res) => {
  const { availabilitySlotId, teacherId, teacherUserId, courseTitle, agenda } = req.body;
  if (!availabilitySlotId || !teacherId || !teacherUserId || !courseTitle || !agenda?.trim()) {
    res.status(400);
    throw new Error("A slot, teacher, course, and agenda are required");
  }
  const teacher = await Teacher.findOneAndUpdate(
    { _id: teacherId, userId: teacherUserId, availability: { $elemMatch: { _id: availabilitySlotId, isBooked: false } }, "courses.courseTitle": courseTitle },
    { $set: { "availability.$.isBooked": true } },
    { new: true, runValidators: true }
  );
  if (!teacher) {
    res.status(409);
    throw new Error("This time slot is no longer available for that course");
  }
  const slot = teacher.availability.id(availabilitySlotId);
  try {
    const appointment = await Appointment.create({
      agenda: agenda.trim(), courseTitle, start: slot.from, end: slot.to,
      studentUserId: req.user.id, teacherUserId, availabilitySlotId, status: "Submitted",
    });
    res.status(201).json(appointment);
  } catch (error) {
    await Teacher.updateOne(
      { _id: teacherId, "availability._id": availabilitySlotId },
      { $set: { "availability.$.isBooked": false } }
    );
    throw error;
  }
});

const getAppointmentsSubmittedbyStudent = asyncHandler(async (req, res) => {
  try {
    const appointment = await Appointment.findById({
      studentUserId: req.user.id,
    });
    res.json(appointment);
  } catch (err) {
    res.status(500).send("Server Error");
  }
});

exports.getAppointments = getAppointments;
exports.getAppointmentById = getAppointmentById;
exports.createAppointment = createAppointment;
exports.updateAppointmentById = updateAppointmentById;
exports.deleteAppointmentById = deleteAppointmentById;
exports.getAppointmentsSubmittedbyStudent = getAppointmentsSubmittedbyStudent;

