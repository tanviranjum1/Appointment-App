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
  createAdminUser,
} = require("../controllers/users-controllers.js");
const protect = require("../middlewares/authMiddleware");
const { authorize } = protect;

router.post("/", registerUser);
router.post("/login", loginUser);
router.post("/admin-create", protect, authorize("admin"), createAdminUser);
router.route("/me").get(protect, getMe);

router.route("/admin-registeruser").patch(protect, authorize("admin"), adminRegisterUser);
router.route("/list").post(protect, authorize("admin"), getUsers);

router.delete("/:id", protect, authorize("admin"), deleteUserById);
router.put("/:id", protect, authorize("admin"), editUserById);
router.get("/:id", protect, authorize("admin"), getUserById);

module.exports = router;

