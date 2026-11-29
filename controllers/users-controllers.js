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
  if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || typeof password !== "string" || password.length < 8 || !["teacher","student"].includes(role))
    return res.status(400).json({ message: "Enter a name, valid email, role and password of at least 8 characters" });
  if (role === "student" && (typeof studentId !== "string" || !studentId.trim() || typeof department !== "string" || !department.trim()))
    return res.status(400).json({ message: "Student ID and department are required" });
  const normalized = email.trim().toLowerCase();
  if (await User.exists({ email: normalized })) return res.status(409).json({ message: "User already exists" });
  const user = await User.create({ name: name.trim(), email: normalized, password: await bcrypt.hash(password, 10), role, isRegistered: Boolean(req.user?.role === "admin") });
  try {
    if (role === "student") await Student.create({ userId: user._id, studentId: studentId.trim(), department: department.trim() });
  } catch (error) {
    if (!(await Student.exists({userId:user._id}))) await User.deleteOne({_id:user._id});
    throw error;
  }
  const data = { _id: user.id, name: user.name, email: user.email, role: user.role };
  if (!req.user) data.token = generateToken(user._id);
  res.status(201).json(data);
});

// @desc    Authenticate a user
// @route   POST /api/users/login
// @access  Public
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Check for user email
  const user = await User.findOne({ email: typeof email === "string" ? email.trim().toLowerCase() : "" });

  if (user && (await bcrypt.compare(password, user.password))) {
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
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
  try {
    const user = await User.findById(req.params.id).select("-password");
    res.json(user);
  } catch (err) {
    res.status(500).send("Server Error");
  }
});

// logged in user, get appointments
const getUsers = asyncHandler(async (req, res) => {
  try {
    const { role } = req.body;

    // Construct the query object with common conditions
    const query = {};

    if (role != "") {
      query.role = role;
    }

    const users = await User.find(query).select("-password");

    res.json(users);
  } catch (err) {
    res.status(500).send("Server Error");
  }
});

const editUserById = asyncHandler(async (req, res) => {
  const userId = req.params.id;

  const { name, email, isRegistered, role } = req.body;

  let user;
  try {
    user = await User.findById(userId);
  } catch (err) {
    res.status(404).json({ error: "user not found to edit" });
  }

  try {
    if (user) {
      user.name = name;
      user.email = email;
      user.role = role;
      user.isRegistered = isRegistered;

      const editeduser = await user.save();
      res.status(200).json({ _id: editeduser._id, name: editeduser.name, email: editeduser.email, role: editeduser.role, isRegistered: editeduser.isRegistered });
    }
  } catch (err) {
    console.log("Server error", err);
  }
});

const adminRegisterUser = asyncHandler(async (req, res) => {
  const { id } = req.body;

  try {
    const user = await User.findById(id);

    if (!user) {
      res.status(404).json({ error: "user not found to edit" });
    }
    user.isRegistered = true;

    try {
      const editeduser = await user.save();
      res.status(200).json({ _id: editeduser._id, isRegistered: editeduser.isRegistered });
    } catch (err) {
      console.log("Server error", err);
    }
  } catch (findError) {
    console.error("Error while finding user:", findError);
    res.status(500).json({ error: "Error while finding user" });
  }
});

const deleteUserById = asyncHandler(async (req, res) => {
  User.findByIdAndRemove(req.params.id)
    .then((user) => res.json({ mgs: "user removed aaaaa" + user }))
    .catch((err) => res.status(404).json({ error: "user not found" + err }));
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
};
