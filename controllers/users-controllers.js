const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const asyncHandler = require("express-async-handler");
const User = require("../model/User");
const Student = require("../model/Student");

// @desc    Register new user
// @route   POST /api/users
// @access  Public
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, studentId, department } = req.body;

  if (!name || !email || !password || !role) {
    res.status(400);
    throw new Error("Please add all fields");
  }
  if (name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || password.length < 8) {
    res.status(400);
    throw new Error("Enter a valid name and email, and a password with at least 8 characters");
  }
  if (!["teacher", "student"].includes(role)) {
    res.status(400);
    throw new Error("Invalid role");
  }
  if (role === "student" && (!studentId?.trim() || !department?.trim())) {
    res.status(400);
    throw new Error("Student ID and department are required");
  }

  // Check if user exists
  const normalizedEmail = email.trim().toLowerCase();
  const userExists = await User.findOne({ email: normalizedEmail });

  if (userExists) {
    res.status(400);
    throw new Error("User already exists");
  }
  if (role === "student" && await Student.findOne({ studentId: studentId.trim() })) {
    res.status(409);
    throw new Error("Student ID already exists");
  }

  // Hash password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  // Create user
  const user = await User.create({
    name,
    email: normalizedEmail,
    password: hashedPassword,
    role,
    isRegistered: false,
  });
  if (role === "student") {
    try {
      await Student.create({ userId: user._id, studentId: studentId.trim(), department: department.trim() });
    } catch (error) {
      await User.deleteOne({ _id: user._id });
      throw error;
    }
  }

  if (user) {
    res.status(201).json({
      _id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isRegistered: user.isRegistered,
    });
  } else {
    res.status(400);
    throw new Error("Invalid user data");
  }
});

// @desc    Authenticate a user
// @route   POST /api/users/login
// @access  Public
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  // Check for user email
  const user = await User.findOne({ email: email.trim().toLowerCase() });

  if (user && (await bcrypt.compare(password, user.password))) {
    if (!user.isRegistered) {
      res.status(403);
      throw new Error("Your registration is pending admin approval");
    }
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isRegistered: user.isRegistered,
      token: generateToken(user._id),
    });
  } else {
    res.status(400);
    throw new Error("Invalid credentials");
  }
});

// @desc    Get user data : get current login user. send token get id from token.
// @route   GET /api/users/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(req.user); // token passed. auth middleware gives back user id if token successful.
});

// Generate JWT.
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });
};

const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select("-password");
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  res.json(user);
});

// logged in user, get appointments
const getUsers = asyncHandler(async (req, res) => {
  try {
    const { role } = req.body;

    // Construct the query object with common conditions
    const query = {};

    if (role && role !== "") {
      query.role = role;
    }

    const users = await User.find(query).select("-password");

    res.json(users);
  } catch (err) {
    res.status(500).send("Server Error");
  }
});

const createAdminUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !["teacher", "student"].includes(role)) {
    res.status(400);
    throw new Error("Name, email, password, and a valid role are required");
  }
  const normalizedEmail = email.trim().toLowerCase();
  if (name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || password.length < 8) {
    res.status(400);
    throw new Error("Enter a valid name and email, and a password with at least 8 characters");
  }
  if (await User.findOne({ email: normalizedEmail })) {
    res.status(409);
    throw new Error("User already exists");
  }
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: await bcrypt.hash(password, 10),
    role,
    isRegistered: true,
  });
  res.status(201).json({ _id: user.id, name: user.name, email: user.email, role: user.role });
});

const editUserById = asyncHandler(async (req, res) => {
  const userId = req.params.id;

  const { name, email, isRegistered, role } = req.body;

  if (!name?.trim() || !email?.trim() || !["admin", "teacher", "student"].includes(role) || typeof isRegistered !== "boolean") {
    res.status(400);
    throw new Error("Name, email, role, and registration status are required");
  }
  const user = await User.findById(userId);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  user.name = name.trim();
  user.email = email.trim().toLowerCase();
  user.role = role;
  user.isRegistered = isRegistered;
  const editeduser = await user.save();
  res.status(200).json({ _id: editeduser._id, name: editeduser.name, email: editeduser.email, role: editeduser.role, isRegistered: editeduser.isRegistered });
});

const adminRegisterUser = asyncHandler(async (req, res) => {
  const { id } = req.body;

  const user = await User.findById(id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  user.isRegistered = true;
  const updatedUser = await user.save();
  res.status(200).json({ _id: updatedUser._id, name: updatedUser.name, email: updatedUser.email, role: updatedUser.role, isRegistered: updatedUser.isRegistered });
});

const deleteUserById = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  await Promise.all([
    require("../model/Teacher").deleteOne({ userId: user._id }),
    require("../model/Student").deleteOne({ userId: user._id }),
    require("../model/Appointment").deleteMany({ $or: [{ studentUserId: user._id }, { teacherUserId: user._id }] }),
  ]);
  res.json({ message: "User removed" });
});

module.exports = {
  registerUser,
  loginUser,
  getMe,
  getUsers,
  getUserById,
  editUserById,
  deleteUserById,
  adminRegisterUser,
  createAdminUser,
};

