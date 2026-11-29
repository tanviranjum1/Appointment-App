const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const asyncHandler = require("express-async-handler");
const User = require("../model/User");
const Student = require("../model/Student");
const Settings=require("../model/InstitutionSettings");
const {currentTenant}=require("../services/tenantContext");
const {transaction,reject}=require("../services/schedulingTransaction");
const Appointment=require("../model/Appointment");
const {getSettings}=require("../services/institutionSettings");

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
  const passwordHash=await bcrypt.hash(password,10);
  const user=await transaction(async session=>{
    const {maxUsers}=currentTenant();
    if(maxUsers){
      const lock=await Settings.updateOne({_id:"institution"},{$inc:{quotaVersion:1}},{session});
      if(!lock.matchedCount)reject(503,"Institution is not initialized");
      if(await User.countDocuments().session(session)>=maxUsers)reject(409,"Institution user limit reached");
    }
    if(await User.exists({email:normalized}).session(session))reject(409,"User already exists");
    const [created]=await User.create([{name:name.trim(),email:normalized,password:passwordHash,role,isRegistered:Boolean(req.user?.role==="admin")}],{session});
    if(role==="student")await Student.create([{userId:created._id,studentId:studentId.trim(),department:department.trim()}],{session});
    return created;
  });
  const data = { institution:currentTenant().slug, _id: user.id, name: user.name, email: user.email, role: user.role };
  if (!req.user) { if((await getSettings()).requireAccountApproval)data.pendingApproval=true;else data.token=generateToken(user._id); }
  res.status(201).json(data);
});

// @desc    Authenticate a user
// @route   POST /api/users/login
// @access  Public
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Check for user email
  const user = await User.findOne({ email: typeof email === "string" ? email.trim().toLowerCase() : "" });

  if (user && typeof password==="string" && (await bcrypt.compare(password, user.password))) {
    if(user.role!=="admin"&&!user.isRegistered&&(await getSettings()).requireAccountApproval)return res.status(403).json({message:"Your account is awaiting administrator approval",code:"ACCOUNT_PENDING"});
    res.json({
      institution:currentTenant().slug,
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
  return jwt.sign({ id, institution:currentTenant().slug }, process.env.JWT_SECRET, {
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

    if (["admin","teacher","student"].includes(role)) {
      query.role = role;
    }

    const users = await User.find(query).select("-password");

    res.json(users);
  } catch (err) {
    res.status(500).send("Server Error");
  }
});

const editUserById=asyncHandler(async(req,res)=>{
 const {name,email,isRegistered,role}=req.body;
 if(typeof name!=="string"||!name.trim()||typeof email!=="string"||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||typeof isRegistered!=="boolean")return res.status(400).json({message:"Invalid user details"});
 const user=await User.findById(req.params.id);
 if(!user)return res.status(404).json({message:"User not found"});
 if(user.role==="admin"||role!==user.role)return res.status(403).json({message:"Administrator accounts and existing roles cannot be changed here"});
 user.name=name.trim();user.email=email.trim().toLowerCase();user.isRegistered=isRegistered;
 await user.save();
 res.json({_id:user._id,name:user.name,email:user.email,role:user.role,isRegistered:user.isRegistered});
});
const adminRegisterUser=asyncHandler(async(req,res)=>{
 const user=await User.findOneAndUpdate({_id:req.body.id,role:{$in:["teacher","student"]}},{$set:{isRegistered:true}},{new:true}).select("-password");
 if(!user)return res.status(404).json({message:"User not found"});
 res.json(user);
});
const deleteUserById=asyncHandler(async(req,res)=>{
 const user=await User.findById(req.params.id);
 if(!user)return res.status(404).json({message:"User not found"});
 return res.status(405).json({message:"User deletion is disabled to preserve appointment history. Change account approval instead."});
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
