const express=require("express");
const asyncHandler=require("express-async-handler");
const protect=require("../middlewares/authMiddleware");
const Appointment=require("../model/Appointment");
const User=require("../model/User");
const {STATUSES,parseRange,summarize}=require("../services/reportPolicy");
const router=express.Router();
router.use(protect);
router.get("/appointments",asyncHandler(async(req,res)=>{
  let range;
  try{range=parseRange(req.query.from,req.query.to);}catch(e){return res.status(400).json({message:e.message});}
  const {status,teacherId,studentId}=req.query;
  const query={start:{$gte:range.start,$lt:range.end}};
  if(req.user.role==="teacher")query.teacherUserId=req.user._id;
  else if(req.user.role==="student")query.studentUserId=req.user._id;
  else if(req.user.role!=="admin")return res.status(403).json({message:"Report access denied"});
  if(status){if(!STATUSES.includes(status))return res.status(400).json({message:"Invalid appointment status"});query.status=status;}
  for(const [value,field] of [[teacherId,"teacherUserId"],[studentId,"studentUserId"]]){
    if(!value)continue;
    if(typeof value!=="string"||!/^[a-f0-9]{24}$/i.test(value))return res.status(400).json({message:"Invalid participant"});
    if(query[field]&&String(query[field])!==value)return res.status(403).json({message:"Report access denied"});
    query[field]=value;
  }
  const docs=await Appointment.find(query).select("teacherUserId studentUserId courseTitle start end status").sort({start:1,_id:1}).limit(5001).lean();
  if(docs.length>5000)return res.status(422).json({message:"Too many records. Choose a shorter date range."});
  const ids=[...new Set(docs.flatMap(a=>[String(a.teacherUserId),String(a.studentUserId)]))];
  const users=await User.find({_id:{$in:ids}}).select("name").lean();
  const names=new Map(users.map(u=>[String(u._id),u.name]));
  const rows=docs.map(a=>({id:String(a._id),teacherId:String(a.teacherUserId),studentId:String(a.studentUserId),teacherName:names.get(String(a.teacherUserId))||"Unknown teacher",studentName:names.get(String(a.studentUserId))||"Unknown student",courseTitle:a.courseTitle,start:a.start,end:a.end,status:a.status}));
  res.json({range,rows,...summarize(rows)});
}));
module.exports=router;
