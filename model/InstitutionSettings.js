const mongoose=require("mongoose");
const schema=new mongoose.Schema({_id:{type:String,default:"institution"},config:{type:mongoose.Schema.Types.Mixed,required:true},quotaVersion:{type:Number,default:0},demoFixture:{type:String,select:false}},{timestamps:true});
module.exports = require("../services/tenantContext").tenantModel("InstitutionSettings",schema);
