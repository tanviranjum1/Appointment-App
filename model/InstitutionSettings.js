const mongoose=require("mongoose");
const schema=new mongoose.Schema({_id:{type:String,default:"institution"},config:{type:mongoose.Schema.Types.Mixed,required:true}},{timestamps:true});
module.exports=mongoose.model("InstitutionSettings",schema);
