const express=require("express"),crypto=require("node:crypto"),bcrypt=require("bcryptjs"),asyncHandler=require("express-async-handler");
const Tenant=require("../model/Tenant"),User=require("../model/User"),Settings=require("../model/InstitutionSettings");
const {validSlug,databaseName,context}=require("../services/tenantRegistry");
const {initialize,runTenant}=require("../services/tenantContext");
const {transaction}=require("../services/schedulingTransaction");
const {normalizeSettings}=require("../services/institutionPolicy");
const router=express.Router();
const digest=s=>crypto.createHash("sha256").update(s).digest();
router.use((req,res,next)=>{
 const secret=process.env.PLATFORM_ADMIN_KEY||"",provided=req.get("Authorization")||"";
 if(secret.length<32)return res.status(503).json({message:"Platform administration is disabled"});
 if(!provided.startsWith("Bearer ")||!crypto.timingSafeEqual(digest(provided.slice(7)),digest(secret)))return res.status(401).json({message:"Platform authorization required"});
 next();
});
const view=t=>({slug:t.slug,name:t.name,status:t.status,plan:t.plan,maxUsers:t.maxUsers,createdAt:t.createdAt});
router.get("/institutions",asyncHandler(async(req,res)=>res.json((await Tenant.find().sort({createdAt:-1}).lean()).map(view))));
function validPlan(plan,maxUsers){return ["starter","standard","custom"].includes(plan)&&Number.isInteger(maxUsers)&&maxUsers>=1&&maxUsers<=100000;}
router.post("/institutions",asyncHandler(async(req,res)=>{
 const {slug,name,adminName,adminEmail,adminPassword,plan="starter",maxUsers=50}=req.body;
 if(!validSlug(slug)||typeof name!=="string"||!name.trim()||name.length>120||typeof adminName!=="string"||!adminName.trim()||adminName.length>120||typeof adminEmail!=="string"||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)||typeof adminPassword!=="string"||adminPassword.length<12||Buffer.byteLength(adminPassword)>72||!validPlan(plan,maxUsers))return res.status(400).json({message:"Enter valid institution and administrator details (password: 12–72 bytes)"});
 if(await Tenant.exists({slug}))return res.status(409).json({message:"Institution code already exists"});
 const record={slug,name:name.trim(),dbName:databaseName(slug),status:"active",plan,maxUsers};
 const ctx=context(record);await initialize(ctx.connection);
 const password=await bcrypt.hash(adminPassword,12);
 try{
   await runTenant(ctx,()=>transaction(async session=>{
     await Tenant.create([record],{session});
     await Settings.create([{_id:"institution",config:normalizeSettings({name:record.name,requireAccountApproval:true})}],{session});
     await User.create([{name:adminName.trim(),email:adminEmail.trim().toLowerCase(),password,role:"admin",isRegistered:true}],{session});
   }));
 }catch(e){if(e.code===11000)return res.status(409).json({message:"Institution code already exists"});throw e;}
 res.status(201).json(view(record));
}));
router.patch("/institutions/:slug",asyncHandler(async(req,res)=>{
 const {status,plan,maxUsers}=req.body;
 if(!validSlug(req.params.slug)||!["active","suspended"].includes(status)||!validPlan(plan,maxUsers))return res.status(400).json({message:"Invalid institution configuration"});
 const item=await Tenant.findOneAndUpdate({slug:req.params.slug},{$set:{status,plan,maxUsers}},{new:true});
 if(!item)return res.status(404).json({message:"Institution not found"});res.json(view(item));
}));
module.exports=router;
