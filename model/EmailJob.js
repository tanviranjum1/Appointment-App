const mongoose=require("mongoose");
const schema=new mongoose.Schema({
 _id:String,recipient:{type:mongoose.Schema.Types.ObjectId,required:true},appointmentId:{type:mongoose.Schema.Types.ObjectId,required:true},
 event:{type:String,required:true},appointmentStart:{type:Date,required:true},status:{type:String,enum:["pending","sending","sent","failed","skipped"],default:"pending"},
 attempts:{type:Number,default:0},nextAttempt:{type:Date,required:true},expiresAt:{type:Date,required:true},leaseUntil:Date,leaseToken:String,providerId:String,
 payload:{type:mongoose.Schema.Types.Mixed,select:false},lastError:String
},{timestamps:true});
schema.index({status:1,nextAttempt:1});schema.index({expiresAt:1},{expireAfterSeconds:604800});
module.exports = require("../services/tenantContext").tenantModel("EmailJob",schema);
