const Teacher = require("../model/Teacher");
const asyncHandler = require("express-async-handler");
const Appointment = require("../model/Appointment.js");

// @route    GET api/teachers/profile/me
// @desc     Get current users profile
// @access   Private
const getMyProfile = asyncHandler(async (req, res) => {
  try {
    const profile = await Teacher.findOne({
      userId: req.user.id,
    });

    res.json(profile);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server Error");
  }
});

// @route    PUT api/teachers/profile/course
// @desc     Add course to a teacher
// @access   Private
const addCourse = asyncHandler(async (req, res) => {
  const { courseTitle, department } = req.body;
  if (typeof courseTitle !== "string" || typeof department !== "string" || !courseTitle.trim() || !department.trim() || courseTitle.length > 200 || department.length > 200)
    return res.status(400).json({ message: "Enter a valid course title and department" });
  let teacher = await Teacher.findOne({ userId: req.user._id });
  if (!teacher) teacher = await Teacher.create({ userId: req.user._id });
  const course = { courseTitle: courseTitle.trim(), department: department.trim() };
  const updated = await Teacher.findOneAndUpdate({ _id: teacher._id, courses: { $not: { $elemMatch: course } } },
    { $push: { courses: course } }, { new: true, runValidators: true });
  if (!updated) return res.status(409).json({ message: "This course is already listed" });
  res.json(updated);
});
const deleteCourse = asyncHandler(async (req, res) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.c_id)) return res.status(400).json({ message: "Invalid course ID" });
  const updated = await Teacher.findOneAndUpdate({ userId: req.user._id, "courses._id": req.params.c_id },
    { $pull: { courses: { _id: req.params.c_id } } }, { new: true });
  if (!updated) return res.status(404).json({ message: "Course not found" });
  res.json(updated.courses);
});

// @route    PUT api/teachers/profile/availability
// @desc     Add profile availability
// @access   Private
const addAvailability = asyncHandler(async (req, res) => {
  const from = new Date(req.body.from), to = new Date(req.body.to);
  if (!req.body.from || !req.body.to || !require("../services/appointmentPolicy").validSlot(from, to))
    return res.status(400).json({ message: "Choose a future start and a later end time" });
  let teacher = await Teacher.findOne({ userId: req.user._id });
  if (!teacher) teacher = await Teacher.create({ userId: req.user._id });
  const updated = await Teacher.findOneAndUpdate({ _id: teacher._id,
    availability: { $not: { $elemMatch: { from: { $lt: to }, to: { $gt: from } } } } },
    { $push: { availability: { from, to, isBooked: false } } }, { new: true, runValidators: true });
  if (!updated) return res.status(409).json({ message: "This slot overlaps an existing slot" });
  res.json(updated);
});

const deleteAvailability = asyncHandler(async (req, res) => {
  if (!/^[a-f0-9]{24}$/i.test(req.params.av_id)) return res.status(400).json({ message: "Invalid slot" });
  const updated = await Teacher.findOneAndUpdate({ userId: req.user._id,
    availability: { $elemMatch: { _id: req.params.av_id, isBooked: { $ne: true } } } },
    { $pull: { availability: { _id: req.params.av_id, isBooked: { $ne: true } } } }, { new: true });
  if (!updated) return res.status(409).json({ message: "Slot not found or already booked" });
  res.json(updated);
});

// logged in user, get appointments
const getAppointmentRequestsForLoggedInTeacher = asyncHandler(
  async (req, res) => {
    try {
      const { status } = req.body;

      // Construct the query object with common conditions
      const query = {
        teacherUserId: req.user.id,
      };

      if (status) {
        query.status = status;
      }
      const appointments = await Appointment.find(query).populate(
        "studentUserId",
        "name"
      );

      res.json(appointments);
    } catch (err) {
      res.status(500).send("Server Error");
    }
  }
);

module.exports = {
  getMyProfile,
  addCourse,
  deleteCourse,
  addAvailability,
  deleteAvailability,
  getAppointmentRequestsForLoggedInTeacher,
};
