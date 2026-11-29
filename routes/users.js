const express = require("express");
const router = express.Router();
const {
  registerUser,
  loginUser,
  getMe,
  getUsers,
  getUserById,
  editUserById,
  deleteUserById,
  adminRegisterUser,
} = require("../controllers/users-controllers.js");
const protect = require("../middlewares/authMiddleware");

router.post("/", registerUser);
router.post("/login", loginUser);
router.route("/me").get(protect, getMe);

const admin = (req, res, next) => req.user.role === "admin" ? next() : res.status(403).json({ message: "Administrator access required" });

router.post("/admin-create", protect, admin, registerUser);
router.route("/admin-registeruser").patch(protect, admin, adminRegisterUser);
router.route("/list").post(protect, admin, getUsers);

router.delete("/:id", protect, admin, deleteUserById);
router.put("/:id", protect, admin, editUserById);
router.get("/:id", protect, admin, getUserById);

module.exports = router;
