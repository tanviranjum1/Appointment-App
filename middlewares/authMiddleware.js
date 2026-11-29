const jwt = require("jsonwebtoken");
const asyncHandler = require("express-async-handler");
const User = require("../model/User");
const {currentTenant}=require("../services/tenantContext");
const {getSettings}=require("../services/institutionSettings");

const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      // Get token from header
      token = req.headers.authorization.split(" ")[1]; // get just the token.

      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if((decoded.institution||"default")!==currentTenant().slug)throw new Error("Wrong institution");

      // Get user from the token
      req.user = await User.findById(decoded.id).select("-password");

      if (!req.user) { res.status(401); throw new Error("Not authorized"); }

    } catch (error) {

      res.status(401);
      throw new Error("Not authorized");
    }
    if(req.user.role!=="admin"&&!req.user.isRegistered&&(await getSettings()).requireAccountApproval)return res.status(403).json({message:"Your account is awaiting administrator approval",code:"ACCOUNT_PENDING"});
    return next();
  }

  if (!token) {
    res.status(401);
    throw new Error("Not authorized, no token");
  }
});

module.exports = protect;

// WHen token sent it's formatted as Bearer token...
