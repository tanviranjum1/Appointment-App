const crypto=require("node:crypto"),mongoose=require("mongoose");
const Tenant=require("../model/Tenant");
const {tenantConnection,initialize,runTenant}=require("./tenantContext");
const validSlug=value=>typeof value==="string"&&/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(value)&&!["default","platform","admin"].includes(value);
const databaseName=slug=>"campus_"+crypto.createHash("sha256").update(mongoose.connection.name+"/"+slug).digest("hex").slice(0,40);
function context(tenant){return {slug:tenant.slug,connection:tenantConnection(tenant.dbName),maxUsers:tenant.maxUsers};}
async function runActiveTenants(work){
 await work();
 for await(const tenant of Tenant.find({status:"active"}).lean().cursor()){
   try{await runTenant(context(tenant),work);}catch{console.error("Tenant worker failed",tenant.slug);}
 }
}
const resolveTenant=async(req,res,next)=>{
 try{
   const slug=req.get("X-Institution-Slug")||"default";
   if(slug==="default")return next();
   if(!validSlug(slug))return res.status(400).json({message:"Invalid institution code"});
   const tenant=await Tenant.findOne({slug}).lean();
   if(!tenant)return res.status(404).json({message:"Institution not found"});
   if(tenant.status!=="active")return res.status(403).json({message:"Institution is suspended"});
   const ctx=context(tenant);await initialize(ctx.connection);
   return runTenant(ctx,next);
 }catch(error){next(error);}
};
module.exports={validSlug,databaseName,context,resolveTenant,runActiveTenants};
