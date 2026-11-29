const mongoose=require("mongoose");
const schema=new mongoose.Schema({
  recipient:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
  appointmentId:{type:mongoose.Schema.Types.ObjectId,ref:"Appointment",required:true},
  event:{type:String,required:true},
  title:{type:String,required:true},
  courseTitle:{type:String,required:true},
  appointmentStart:{type:Date,required:true},
  readAt:{type:Date,default:null}
},{timestamps:true});
schema.index({recipient:1,readAt:1,createdAt:-1});
schema.index({recipient:1,createdAt:-1});
module.exports = require("../services/tenantContext").tenantModel("Notification",schema);
