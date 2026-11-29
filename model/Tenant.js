const mongoose=require("mongoose");
// Registry belongs to the platform DB, never to a tenant model context.
const schema=new mongoose.Schema({
 slug:{type:String,required:true,unique:true},name:{type:String,required:true},dbName:{type:String,required:true,unique:true},
 status:{type:String,enum:["active","suspended"],default:"active"},
 plan:{type:String,enum:["starter","standard","custom"],default:"starter"},
 maxUsers:{type:Number,default:50,min:1,max:100000}
},{timestamps:true});
module.exports=mongoose.model("Tenant",schema);
