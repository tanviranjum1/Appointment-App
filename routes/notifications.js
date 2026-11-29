const express=require("express");
const asyncHandler=require("express-async-handler");
const protect=require("../middlewares/authMiddleware");
const Notification=require("../model/Notification");
const Appointment=require("../model/Appointment");
const {upcomingWindow}=require("../services/notificationPolicy");
const router=express.Router();
router.use(protect);
router.get("/",asyncHandler(async(req,res)=>{
  const scope=req.user.role==="teacher"?{teacherUserId:req.user._id}:req.user.role==="student"?{studentUserId:req.user._id}:null;
  const [items,unread,reminders]=await Promise.all([
    Notification.find({recipient:req.user._id}).sort({createdAt:-1}).limit(50).lean(),
    Notification.countDocuments({recipient:req.user._id,readAt:null}),
    scope?Appointment.find({...scope,status:"Approved",start:upcomingWindow()}).select("courseTitle start end").sort({start:1}).lean():[]
  ]);
  res.json({items,unread,reminders});
}));
router.patch("/read-all",asyncHandler(async(req,res)=>{
  await Notification.updateMany({recipient:req.user._id,readAt:null},{$set:{readAt:new Date()}});res.json({ok:true});
}));
router.patch("/:id/read",asyncHandler(async(req,res)=>{
  if(!/^[a-f0-9]{24}$/i.test(req.params.id))return res.status(400).json({message:"Invalid notification"});
  const item=await Notification.findOneAndUpdate({_id:req.params.id,recipient:req.user._id},{$set:{readAt:new Date()}},{new:true});
  if(!item)return res.status(404).json({message:"Notification not found"});res.json(item);
}));
module.exports=router;
