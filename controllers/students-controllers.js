const Appointment = require("../model/Appointment");
const Student = require("../model/Student");
const Teacher = require("../model/Teacher");
const User = require("../model/User");
const asyncHandler = require("express-async-handler");

// @route    GET api/students/searchTeacher
// @desc     find by course or department or course and department
// @access   Public
const searchTeacher = asyncHandler(async (req, res) => {
  try {
    const { courseTitle, department } = req.body;

    let query = {};

    if (courseTitle && department) {
      query.$and = [
        { "courses.courseTitle": { $regex: courseTitle, $options: "i" } },
        { "courses.department": { $regex: department, $options: "i" } },
      ];
    } else if (courseTitle) {
      query["courses.courseTitle"] = { $regex: courseTitle, $options: "i" };
    } else if (department) {
      query["courses.department"] = { $regex: department, $options: "i" };
    }
    const foundTeacher = await Teacher.find(query).populate("userId", "name email");

    if (!foundTeacher || foundTeacher.length === 0) {
      return res.status(400).json({ msg: "No such teacher" });
    }

    return res.status(200).json(foundTeacher);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ msg: "Server error" + req.body });
  }
});

// @route    GET api/students/getCoursesAndDepartments
// @desc     get courses and department unique list.
// @access   Public
const getCoursesAndDepartments = asyncHandler(async (req, res) => {
  try {
    const courses = await Teacher.aggregate([
      { $unwind: "$courses" }, // Unwind the courses array
      {
        $group: {
          _id: null,
          uniqueCourses: { $addToSet: "$courses.courseTitle" },
          uniqueDepartments: { $addToSet: "$courses.department" },
        },
      },
    ]);

    if (!courses || courses.length === 0) {
      return res
        .status(400)
        .json({ msg: "No courses or departments currently available" });
    }

    const uniqueCourses = courses[0].uniqueCourses;
    const uniqueDepartments = courses[0].uniqueDepartments;
    const list = { courses: uniqueCourses, departments: uniqueDepartments };

    return res.status(200).json(list);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ msg: "Server error" });
  }
});

// logged in user, get appointments of student using token id.
const getAppointmentsOfStudent = asyncHandler(async (req, res) => {
  try {
    const appointments = await Appointment.find({
      studentUserId: req.user.id,
    }).populate("teacherUserId", "name");

    res.json(appointments);
  } catch (err) {
    res.status(500).send("Server Error");
  }
});

const createProfile = asyncHandler(async (req, res) => {
  const { studentId, department } = req.body;
  const userId = req.user.role === "admin" ? req.body.userId : req.user.id;
  if (!studentId?.trim() || !department?.trim() || !userId) {
    res.status(400);
    throw new Error("Student ID and department are required");
  }
  const user = await User.findById(userId);
  if (!user || user.role !== "student") {
    res.status(404);
    throw new Error("Student user not found");
  }
  if (req.user.role !== "admin" && userId !== req.user.id) {
    res.status(403);
    throw new Error("Forbidden");
  }
  const existing = await Student.findOne({ $or: [{ userId }, { studentId: studentId.trim() }] });
  if (existing) {
    res.status(409);
    throw new Error("Student profile or ID already exists");
  }

  const createdStudentProfile = new Student({
    studentId,
    department,
    userId,
  });

  try {
    const student = await createdStudentProfile.save();
    res.status(201).json(student);
  } catch (err) {
    if (err.name === "ValidationError") res.status(400);
    throw err;
  }
});

module.exports = {
  searchTeacher,
  getCoursesAndDepartments,
  createProfile,
  getAppointmentsOfStudent,
};

