const express=require("express"),asyncHandler=require("express-async-handler");
const protect=require("../middlewares/authMiddleware");
const InstitutionSettings=require("../model/InstitutionSettings");
const {getSettings}=require("../services/institutionSettings");
const {normalizeSettings}=require("../services/institutionPolicy");
const router=express.Router();
router.get("/",asyncHandler(async(req,res)=>res.json(await getSettings())));
router.put("/",protect,asyncHandler(async(req,res)=>{
 if(req.user.role!=="admin")return res.status(403).json({message:"Administrator access required"});
 let config;try{config=normalizeSettings(req.body);}catch(e){return res.status(400).json({message:e.message});}
 await InstitutionSettings.findByIdAndUpdate("institution",{$set:{config}},{upsert:true,new:true});
 res.json(config);
}));
module.exports=router;
