const test = require("node:test");
const assert = require("node:assert/strict");
const protect = require("../middlewares/authMiddleware");
const Teacher = require("../model/Teacher");
const Appointment = require("../model/Appointment");
const User = require("../model/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { createAppointment, updateAppointmentById } = require("../controllers/appointments-controllers");
const { loginUser } = require("../controllers/users-controllers");

const invoke = (handler, req) => new Promise((resolve, reject) => {
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { resolve({ statusCode: this.statusCode, body }); return this; },
  };
  handler(req, res, (error) => error ? reject(error) : resolve({ statusCode: res.statusCode }));
});

test("role authorization denies a student access to admin operations", async () => {
  const authorizeAdmin = protect.authorize("admin");
  await assert.rejects(
    invoke(authorizeAdmin, { user: { role: "student" } }),
    (error) => error.message === "Forbidden"
  );
});

test("role authorization permits the required role", async () => {
  let called = false;
  protect.authorize("teacher")({ user: { role: "teacher" } }, {}, () => { called = true; });
  assert.equal(called, true);
});

test("pending registrations cannot log in before admin approval", async (t) => {
  const originalFindOne = User.findOne;
  const originalCompare = bcrypt.compare;
  t.after(() => {
    User.findOne = originalFindOne;
    bcrypt.compare = originalCompare;
  });
  User.findOne = async () => ({
    _id: "pending-user-id", name: "Pending Student", email: "pending@example.edu",
    role: "student", isRegistered: false, password: "hashed-password",
  });
  bcrypt.compare = async () => true;

  await assert.rejects(
    invoke(loginUser, { body: { email: "pending@example.edu", password: "password123" } }),
    (error) => error.message === "Your registration is pending admin approval"
  );
});

test("a previously issued token cannot bypass pending approval", async (t) => {
  const originalVerify = jwt.verify;
  const originalFindById = User.findById;
  t.after(() => {
    jwt.verify = originalVerify;
    User.findById = originalFindById;
  });
  jwt.verify = () => ({ id: "pending-user-id" });
  User.findById = () => ({ select: async () => ({ id: "pending-user-id", role: "student", isRegistered: false }) });

  await assert.rejects(
    invoke(protect, { headers: { authorization: "Bearer test-token" } }),
    (error) => error.message === "Your registration is pending admin approval"
  );
});

test("appointment creation claims the slot and uses the authenticated student", async (t) => {
  const originalFindOneAndUpdate = Teacher.findOneAndUpdate;
  const originalCreate = Appointment.create;
  t.after(() => {
    Teacher.findOneAndUpdate = originalFindOneAndUpdate;
    Appointment.create = originalCreate;
  });
  const slotId = "64b000000000000000000001";
  let claimQuery;
  Teacher.findOneAndUpdate = async (query) => {
    claimQuery = query;
    return { availability: { id: () => ({ from: new Date("2030-01-01T09:00:00Z"), to: new Date("2030-01-01T10:00:00Z") }) } };
  };
  Appointment.create = async (document) => document;

  const result = await invoke(createAppointment, {
    user: { id: "student-user-id", role: "student" },
    body: {
      availabilitySlotId: slotId,
      teacherId: "teacher-profile-id",
      teacherUserId: "teacher-user-id",
      courseTitle: "Calculus I",
      agenda: "Review integrals",
      studentUserId: "forged-student-id",
      status: "Approved",
    },
  });

  assert.equal(claimQuery.availability.$elemMatch.isBooked, false);
  assert.equal(result.statusCode, 201);
  assert.equal(result.body.studentUserId, "student-user-id");
  assert.equal(result.body.status, "Submitted");
  assert.equal(result.body.availabilitySlotId, slotId);
});

test("appointment creation returns conflict when another request already claimed the slot", async (t) => {
  const originalFindOneAndUpdate = Teacher.findOneAndUpdate;
  t.after(() => { Teacher.findOneAndUpdate = originalFindOneAndUpdate; });
  Teacher.findOneAndUpdate = async () => null;

  await assert.rejects(
    invoke(createAppointment, {
      user: { id: "student-user-id", role: "student" },
      body: {
        availabilitySlotId: "64b000000000000000000001",
        teacherId: "teacher-profile-id",
        teacherUserId: "teacher-user-id",
        courseTitle: "Calculus I",
        agenda: "Review integrals",
      },
    }),
    (error) => error.message === "This time slot is no longer available for that course"
  );
});

test("rejecting a request releases its claimed availability slot", async (t) => {
  const originalFindOne = Appointment.findOne;
  const originalUpdateOne = Teacher.updateOne;
  t.after(() => {
    Appointment.findOne = originalFindOne;
    Teacher.updateOne = originalUpdateOne;
  });
  let releasedQuery;
  const appointment = {
    availabilitySlotId: "64b000000000000000000001",
    teacherUserId: "teacher-user-id",
    status: "Submitted",
    async save() { return this; },
  };
  Appointment.findOne = async () => appointment;
  Teacher.updateOne = async (query) => { releasedQuery = query; return { modifiedCount: 1 }; };

  const result = await invoke(updateAppointmentById, {
    params: { id: "64b000000000000000000002" },
    body: { status: "Rejected" },
    user: { id: "teacher-user-id", role: "teacher" },
  });

  assert.equal(result.statusCode, 200);
  assert.equal(releasedQuery.userId, "teacher-user-id");
  assert.equal(releasedQuery["availability._id"], appointment.availabilitySlotId);
});

