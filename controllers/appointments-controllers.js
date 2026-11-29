const mongoose = require("mongoose");
const Appointment = require("../model/Appointment");
const Teacher = require("../model/Teacher");
const User = require("../model/User");
const asyncHandler = require("express-async-handler");
const { ACTIVE, transitionAllowed, validSlot } = require("../services/appointmentPolicy");

const fail = (res, code, message) => res.status(code).json({ message });
const validId = id => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);
const scope = user => user.role === "admin" ? {} : user.role === "teacher"
  ? { teacherUserId: user._id } : { studentUserId: user._id };
const populated = query => query.populate("teacherUserId", "name").populate("studentUserId", "name");

const getAppointments = asyncHandler(async (req, res) => {
  res.json(await populated(Appointment.find(scope(req.user))).sort({ start: 1 }));
});
const getAppointmentById = asyncHandler(async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 400, "Invalid appointment ID");
  const item = await populated(Appointment.findOne({ ...scope(req.user), _id: req.params.id }));
  if (!item) return fail(res, 404, "Appointment not found");
  res.json(item);
});

async function releaseSlot(teacherId, slotId, reservationId) {
  if (!slotId) return;
  await Teacher.updateOne({ userId: teacherId, availability: { $elemMatch: { _id: slotId, reservationId } } },
    { $set: { "availability.$.isBooked": false }, $unset: { "availability.$.reservationId": 1 } });
}

const createAppointment = asyncHandler(async (req, res) => {
  if (req.user.role !== "student") return fail(res, 403, "Only students can request appointments");
  const { teacherUserId, slotId, agenda, courseTitle } = req.body;
  if (!validId(teacherUserId) || !validId(slotId) || typeof agenda !== "string" || !agenda.trim() || agenda.trim().length > 1000 || typeof courseTitle !== "string")
    return fail(res, 400, "Choose a teacher, slot, course and an agenda (1–1000 characters)");
  if (!(await User.exists({ _id: teacherUserId, role: "teacher" }))) return fail(res, 404, "Teacher not found");
  const teacher = await Teacher.findOne({ userId: teacherUserId });
  const slot = teacher && teacher.availability.id(slotId);
  if (!slot || !teacher.courses.some(c => c.courseTitle === courseTitle)) return fail(res, 404, "Slot or course not found");
  if (!validSlot(slot.from, slot.to) || slot.isBooked) return fail(res, 409, "This slot is no longer available");
  const conflict = await Appointment.exists({ status: { $in: ACTIVE }, start: { $lt: slot.to }, end: { $gt: slot.from },
    $or: [{ teacherUserId }, { studentUserId: req.user._id }] });
  if (conflict) return fail(res, 409, "An existing appointment overlaps this time");
  const reservationId = new mongoose.Types.ObjectId();
  // Atomic claim of the teacher slot, including any overlapping reserved legacy slot.
  const claimed = await Teacher.updateOne({ _id: teacher._id, $and: [
    { availability: { $elemMatch: { _id: slotId, isBooked: { $ne: true }, from: slot.from, to: slot.to } } },
    { availability: { $not: { $elemMatch: { isBooked: true, from: { $lt: slot.to }, to: { $gt: slot.from } } } } }
  ] }, { $set: { "availability.$[slot].isBooked": true, "availability.$[slot].reservationId": reservationId } }, { arrayFilters: [{ "slot._id": slot._id }] });
  if (!claimed.modifiedCount) return fail(res, 409, "Someone has already reserved this time. Choose another slot.");
  let item;
  try {
    item = await Appointment.create({ _id: reservationId, slotId, studentUserId: req.user._id, teacherUserId,
      agenda: agenda.trim(), courseTitle, start: slot.from, end: slot.to, status: "Submitted",
      history: [{ status: "Submitted", at: new Date(), by: req.user._id }] });
  } catch (err) {
    // Do not unlock a reservation if a write succeeded but its response was lost.
    if (!(await Appointment.exists({ _id: reservationId }))) await releaseSlot(teacherUserId, slotId, reservationId);
    throw err;
  }
  res.status(201).json(item);
});

const updateAppointmentById = asyncHandler(async (req, res) => {
  if (!validId(req.params.id)) return fail(res, 400, "Invalid appointment ID");
  const item = await Appointment.findOne({ ...scope(req.user), _id: req.params.id });
  if (!item) return fail(res, 404, "Appointment not found");
  const { status } = req.body;
  if (!transitionAllowed(req.user.role, item.status, status, item.start, item.end)) return fail(res, 409, "This status change is not allowed");
  const updated = await Appointment.findOneAndUpdate({ _id: item._id, status: item.status },
    { $set: { status }, $push: { history: { status, at: new Date(), by: req.user._id } } }, { new: true, runValidators: true });
  if (!updated) return fail(res, 409, "Appointment changed. Refresh and try again.");
  if (["Rejected", "Cancelled"].includes(status)) await releaseSlot(item.teacherUserId, item.slotId, item._id);
  res.json(updated);
});
module.exports = { getAppointments, getAppointmentById, createAppointment, updateAppointmentById };
