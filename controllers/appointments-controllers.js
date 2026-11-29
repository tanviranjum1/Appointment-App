const mongoose = require("mongoose");
const Appointment = require("../model/Appointment");
const Teacher = require("../model/Teacher");
const User = require("../model/User");
const asyncHandler = require("express-async-handler");
const { ACTIVE, transitionAllowed, validSlot } = require("../services/appointmentPolicy");
const { transaction, lockUser, reject } = require("../services/schedulingTransaction");
const {notify}=require("../services/notifications");
const {getSettings}=require("../services/institutionSettings");
const {slotViolation,cancellationViolation}=require("../services/institutionPolicy");

const validId = id => typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);
const scope = user => user.role === "admin" ? {} : user.role === "teacher"
  ? { teacherUserId: user._id } : { studentUserId: user._id };
const populated = query => query.populate("teacherUserId", "name").populate("studentUserId", "name");
const getAppointments = asyncHandler(async (req, res) => {
  res.json(await populated(Appointment.find(scope(req.user))).sort({ start: 1 }));
});
async function findOwned(req, session) {
  if (!validId(req.params.id)) reject(400, "Invalid appointment ID");
  const item = await Appointment.findOne({ ...scope(req.user), _id: req.params.id }).session(session || null);
  if (!item) reject(404, "Appointment not found");
  return item;
}
const getAppointmentById = asyncHandler(async (req, res) => {
  const item = await findOwned(req);
  res.json(await item.populate(["teacherUserId", "studentUserId"].map(path => ({path, select:"name"}))));
});
async function teacherSlot(teacherUserId, slotId, courseTitle, session, settings) {
  await lockUser(teacherUserId, "teacher", session);
  if(settings.requireAccountApproval && !(await User.exists({_id:teacherUserId,isRegistered:true}).session(session))) reject(403,"Teacher account is not approved");
  const teacher = await Teacher.findOne({ userId: teacherUserId }).session(session);
  const slot = teacher && teacher.availability.id(slotId);
  if (!slot || !teacher.courses.some(c => c.courseTitle === courseTitle)) reject(404, "Slot or course not found");
  if (!validSlot(slot.from, slot.to) || slot.isBooked) reject(409, "This slot is no longer available");
  const violation=slotViolation(slot.from,slot.to,settings);if(violation)reject(409,violation);
  return {teacher, slot};
}
async function claimSlot(teacher, slot, studentId, reservationId, session, excludedId) {
  const exact = await Appointment.exists({teacherUserId:teacher.userId,slotId:slot._id,status:{$in:ACTIVE},...(excludedId?{_id:{$ne:excludedId}}:{})}).session(session);
  if (exact) reject(409,"This slot already has an active appointment");
  const conflict = await Appointment.exists({
    ...(excludedId ? { _id: { $ne: excludedId } } : {}),
    status: { $in: ACTIVE }, start: { $lt: slot.to }, end: { $gt: slot.from },
    $or: [{ teacherUserId: teacher.userId }, { studentUserId: studentId }]
  }).session(session);
  if (conflict) reject(409, "An existing appointment overlaps this time");
  const claimed = await Teacher.updateOne({ _id: teacher._id, $and: [
    { availability: { $elemMatch: { _id: slot._id, isBooked: { $ne: true }, from: slot.from, to: slot.to } } },
    { availability: { $not: { $elemMatch: { isBooked: true, from: { $lt: slot.to }, to: { $gt: slot.from } } } } }
  ] }, { $set: { "availability.$[slot].isBooked": true, "availability.$[slot].reservationId": reservationId } },
  { session, arrayFilters: [{ "slot._id": slot._id }] });
  if (!claimed.modifiedCount) reject(409, "Someone has reserved this time. Choose another slot.");
  const verified=await Teacher.findOne({_id:teacher._id,availability:{$elemMatch:{_id:slot._id,isBooked:true,reservationId}}}).session(session);
  if(!verified) reject(409,"Slot reservation could not be verified");
}
async function releaseSlot(item, session) {
  if (!item.slotId) return; // Legacy records are reconciled separately, never guessed.
  const result = await Teacher.updateOne({ userId: item.teacherUserId,
    availability: { $elemMatch: { _id: item.slotId, reservationId: item._id } } },
    { $set: { "availability.$.isBooked": false }, $unset: { "availability.$.reservationId": 1 } }, { session });
  if (!result.modifiedCount) reject(409, "Reservation data is inconsistent. Contact the administrator.");
}
const createAppointment = asyncHandler(async (req, res) => {
  if (req.user.role !== "student") reject(403, "Only students can request appointments");
  const { teacherUserId, slotId, agenda, courseTitle } = req.body;
  if (!validId(teacherUserId) || !validId(slotId) || typeof agenda !== "string" || !agenda.trim() || agenda.trim().length > 1000 || typeof courseTitle !== "string")
    reject(400, "Choose a teacher, slot, course and an agenda (1–1000 characters)");
  const item = await transaction(async session => {
    await lockUser(req.user._id, "student", session);
    const settings=await getSettings(session);
    if(settings.requireAccountApproval&&!(await User.exists({_id:req.user._id,isRegistered:true}).session(session)))reject(403,"Account approval required");
    if(settings.maxActiveBookings&&await Appointment.countDocuments({studentUserId:req.user._id,status:{$in:ACTIVE},end:{$gt:new Date()}}).session(session)>=settings.maxActiveBookings)reject(409,"Active appointment limit reached");
    const {teacher,slot} = await teacherSlot(teacherUserId, slotId, courseTitle, session,settings);
    const status=settings.requireTeacherApproval?"Submitted":"Approved";
    const id = new mongoose.Types.ObjectId();
    await claimSlot(teacher, slot, req.user._id, id, session);
    const [created] = await Appointment.create([{ _id:id, slotId, studentUserId:req.user._id, teacherUserId,
      agenda:agenda.trim(), courseTitle, start:slot.from, end:slot.to, status,
      history:[{status,at:new Date(),by:req.user._id,action:"Requested"}] }], {session});
    await notify(created,req.user._id,status==="Approved"?"AutoApproved":"Requested",session);
    return created;
  });
  res.status(201).json(item);
});
const updateAppointmentById = asyncHandler(async (req, res) => {
  const {status} = req.body;
  const updated = await transaction(async session => {
    const item = await findOwned(req, session);
    if (!transitionAllowed(req.user.role,item.status,status,item.start,item.end)) reject(409,"This status change is not allowed");
    if(req.user.role==="student"&&status==="Cancelled"){const reason=cancellationViolation(item.start,await getSettings(session));if(reason)reject(409,reason);}
    if (["Rejected","Cancelled"].includes(status)) await releaseSlot(item,session);
    item.status = status;
    item.history.push({status,at:new Date(),by:req.user._id});
    await item.save({session});
    await notify(item,req.user._id,status,session);
    return item;
  });
  res.json(updated);
});
function canReschedule(item, user) {
  return user.role === "student" && ACTIVE.includes(item.status) && item.start > new Date() && Boolean(item.slotId);
}
const getRescheduleSlots = asyncHandler(async (req,res) => {
  const item=await findOwned(req);
  if(!canReschedule(item,req.user)) reject(409,"Only future active appointments with a linked slot can be rescheduled");
  const settings=await getSettings();
  const notice=cancellationViolation(item.start,settings);if(notice)reject(409,notice);
  const teacher=await Teacher.findOne({userId:item.teacherUserId});
  if(!teacher || !teacher.courses.some(c=>c.courseTitle===item.courseTitle)) return res.json([]);
  const conflicts=await Appointment.find({_id:{$ne:item._id},status:{$in:ACTIVE},end:{$gt:new Date()},$or:[{studentUserId:item.studentUserId},{teacherUserId:item.teacherUserId}]}).select("start end").lean();
  const slots=teacher.availability.filter(s=>!s.isBooked && !slotViolation(s.from,s.to,settings) &&
    !conflicts.some(a=>a.start<s.to && a.end>s.from) &&
    !teacher.availability.some(other=>other.isBooked && String(other._id)!==String(item.slotId) && other.from<s.to && other.to>s.from));
  res.json(slots.map(s=>({_id:s._id,from:s.from,to:s.to})).sort((a,b)=>a.from-b.from));
});
const rescheduleAppointment = asyncHandler(async (req,res) => {
  if(req.user.role!=="student") reject(403,"Only students can request a new appointment time");
  if(!validId(req.body.slotId)) reject(400,"Select a valid new slot");
  const updated=await transaction(async session=>{
    await lockUser(req.user._id,"student",session);
    const item=await findOwned(req,session);
    if(!canReschedule(item,req.user)) reject(409,"This appointment cannot be rescheduled");
    if(String(item.slotId)===req.body.slotId) reject(400,"Choose a different slot");
    const settings=await getSettings(session);
    const notice=cancellationViolation(item.start,settings);if(notice)reject(409,notice);
    const {teacher,slot}=await teacherSlot(String(item.teacherUserId),req.body.slotId,item.courseTitle,session,settings);
    const previousStart=item.start, previousEnd=item.end;
    // Release and claim are one transaction: a failed claim restores the original reservation.
    await releaseSlot(item,session);
    await claimSlot(teacher,slot,item.studentUserId,item._id,session,item._id);
    item.slotId=slot._id;item.start=slot.from;item.end=slot.to;item.status=settings.requireTeacherApproval?"Submitted":"Approved";
    item.history.push({status:item.status,action:"Rescheduled",at:new Date(),by:req.user._id,previousStart,previousEnd,newStart:slot.from,newEnd:slot.to});
    await item.save({session});
    await notify(item,req.user._id,item.status==="Approved"?"AutoRescheduled":"Rescheduled",session);
    return item;
  });
  res.json(updated);
});
const updateNotes=asyncHandler(async(req,res)=>{
  if(req.user.role!=="teacher") reject(403,"Only the assigned teacher can edit meeting notes");
  const {meetingSummary,followUp}=req.body;
  if(typeof meetingSummary!=="string"||typeof followUp!=="string"||meetingSummary.length>2000||followUp.length>1000) reject(400,"Meeting summary or follow-up is too long");
  const item=await transaction(async session=>{
    const a=await findOwned(req,session);
    if(a.status!=="Completed") reject(409,"Meeting notes can be added after completion");
    a.meetingSummary=meetingSummary.trim();a.followUp=followUp.trim();a.notesUpdatedAt=new Date();
    a.history.push({status:a.status,action:"Meeting summary updated",at:new Date(),by:req.user._id});
    await a.save({session});await notify(a,req.user._id,"Notes",session);return a;
  });res.json(item);
});
module.exports={getAppointments,getAppointmentById,createAppointment,updateAppointmentById,getRescheduleSlots,rescheduleAppointment,updateNotes};
