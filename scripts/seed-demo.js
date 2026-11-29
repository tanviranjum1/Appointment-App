// Local, fictional data only. Never seed an existing production workspace.
require("dotenv").config();
const mongoose=require("mongoose"),bcrypt=require("bcryptjs"),assert=require("node:assert/strict");
require("../server"); // Registers the actual application models; does not start HTTP.
const Tenant=require("../model/Tenant"),User=require("../model/User"),Student=require("../model/Student"),Teacher=require("../model/Teacher"),Appointment=require("../model/Appointment"),Notification=require("../model/Notification"),Settings=require("../model/InstitutionSettings"),EmailJob=require("../model/EmailJob");
const {databaseName,context}=require("../services/tenantRegistry"),{runTenant,initialize}=require("../services/tenantContext"),{transaction}=require("../services/schedulingTransaction"),{normalizeSettings}=require("../services/institutionPolicy");
const PASSWORD="CampusDemo!2026",definitions=[{slug:"demo-alpha",name:"Demo Alpha College"},{slug:"demo-beta",name:"Demo Beta University"}];
const models=[User,Student,Teacher,Appointment,Notification,Settings,EmailJob];
const reset=process.argv.includes("--reset");
function safeUri(uri){
 let parsed;try{parsed=new URL(uri);}catch{throw Error("Set MONGO_URI to a local demo replica-set URL");}
 if(parsed.protocol!=="mongodb:"||!["127.0.0.1","localhost"].includes(parsed.hostname)||parsed.pathname!=="/campus_appointments_demo"||parsed.username||parsed.password||parsed.searchParams.get("replicaSet")!=="rs0")throw Error("Refusing to seed: use local campus_appointments_demo with replicaSet=rs0");
 return uri;
}
async function seed(def,passwordHash){
 const existing=await Tenant.findOne({slug:def.slug}).lean();
 const dbName=databaseName(def.slug);
 if(existing&&(existing.name!==def.name||existing.dbName!==dbName))throw Error("Existing institution does not match demo fixture: "+def.slug);
 if(existing&&!reset)throw Error("Demo already exists. Use npm run seed:demo -- --reset to reset only the two demo institutions.");
 const record={...def,dbName,status:"active",plan:"starter",maxUsers:50};
 const ctx=context(record);await initialize(ctx.connection);
 return runTenant(ctx,async()=>{
  if(!existing){for(const model of models)if(await model.exists({}))throw Error("Refusing to seed nonempty unregistered database");}
  if(existing){const marker=await Settings.findById("institution").select("+demoFixture").lean();if(marker?.demoFixture!=="appointment-demo-v1")throw Error("Refusing to reset unmarked data");}
  await transaction(async session=>{
   if(existing){for(const model of models)await model.deleteMany({},{session});await Tenant.updateOne({slug:def.slug},{$set:record},{session});}
   else await Tenant.create([record],{session});
   await Settings.create([{_id:"institution",config:normalizeSettings({name:def.name,contactEmail:"admin@demo.example.test",requireAccountApproval:true}),demoFixture:"appointment-demo-v1"}],{session});
   const spec=[["admin","Institution Admin","admin",true],["teacher1","Amina Rahman","teacher",true],["teacher2","Karim Ahmed","teacher",true],["student1","Nadia Islam","student",true],["student2","Rafi Hasan","student",true],["student3","Sadia Chowdhury","student",true],["pending","Pending Student","student",false]];
   const users={};for(const [key,name,role,approved] of spec){const [u]=await User.create([{name,email:key+"@demo.example.test",password:passwordHash,role,isRegistered:approved}],{session});users[key]=u;}
   for(const [i,key] of ["student1","student2","student3","pending"].entries())await Student.create([{userId:users[key]._id,studentId:"DEMO-"+(i+1),department:i===1?"Business":"Computer Science"}],{session});
   // Relative hours: examples remain usable regardless of the date of seeding.
   const now=Date.now(),slot=(hours)=>({from:new Date(now+hours*3600000),to:new Date(now+(hours+0.5)*3600000)});
   const definitions=[
    ["teacher1","student1","Submitted",48,"Assignment review"],
    ["teacher1","student1","Approved",2,"Project consultation"],
    ["teacher1","student2","Approved",-2,"Meeting awaiting outcome"],
    ["teacher1","student1","Completed",-48,"Completed project review"],
    ["teacher1","student2","Rejected",-24,"Declined consultation"],
    ["teacher2","student1","Cancelled",72,"Cancelled consultation"],
    ["teacher2","student2","No-show",-72,"Missed consultation"],
    ["teacher2","student3","Approved",96,"Career guidance"]
   ];
   const course={teacher1:{courseTitle:"Software Engineering",department:"Computer Science"},teacher2:{courseTitle:"Business Communication",department:"Business"}};
   const profiles={};for(const key of ["teacher1","teacher2"]){
    const [profile]=await Teacher.create([{userId:users[key]._id,courses:[course[key]],availability:[...definitions.filter(d=>d[0]===key).map(d=>slot(d[3])),...([24,25,120,121].map(slot))]}],{session});profiles[key]=profile;
   }
   const index={teacher1:0,teacher2:0};
   for(const [teacher,student,status,hours,agenda] of definitions){
    const profile=profiles[teacher],s=profile.availability[index[teacher]++],id=new mongoose.Types.ObjectId();
    if(!["Rejected","Cancelled"].includes(status)){s.isBooked=true;s.reservationId=id;}
    const history=[{status:"Submitted",action:"Requested",by:users[student]._id,at:new Date(Math.min(now-60000,+s.from-3600000))}];
    if(status!=="Submitted")history.push({status,by:users[teacher]._id,at:new Date(Math.min(now-1000,+s.from-60000))});
    await Appointment.create([{_id:id,teacherUserId:users[teacher]._id,studentUserId:users[student]._id,courseTitle:course[teacher].courseTitle,start:s.from,end:s.to,slotId:s._id,status,agenda,history,...(status==="Completed"?{meetingSummary:"Reviewed project progress and discussed improvements.",followUp:"Prepare a revised project outline.",notesUpdatedAt:new Date(now-86400000)}:{})}],{session});
    const recipient=status==="Submitted"?users[teacher]:users[student];
    await Notification.create([{recipient:recipient._id,appointmentId:id,event:status==="Submitted"?"Requested":status,title:status==="Submitted"?"New appointment request":"Appointment "+status.toLowerCase(),courseTitle:course[teacher].courseTitle,appointmentStart:s.from,readAt:null}],{session});
   }
   for(const profile of Object.values(profiles))await profile.save({session});
  });
  assert.equal(await User.countDocuments(),7);assert.equal(await Student.countDocuments(),4);assert.equal(await Teacher.countDocuments(),2);assert.equal(await Appointment.countDocuments(),8);assert.equal(await Notification.countDocuments(),8);
  assert.equal(await EmailJob.countDocuments(),0);
  assert.equal(await Appointment.countDocuments({status:"Approved",start:{$gt:new Date()}}),2);
  console.log(def.slug+": 7 users, 2 teachers, 8 appointments, 8 notifications; free booking slots and meeting outcomes ready.");
 });
}
(async()=>{
 if(process.env.EMAIL_WORKER_ENABLED==="true")throw Error("Disable EMAIL_WORKER_ENABLED before using demo data");
 await mongoose.connect(safeUri(process.env.MONGO_URI));
 assert.equal(mongoose.connection.name,"campus_appointments_demo");
 await Promise.all([initialize(),Tenant.init()]);
 const passwordHash=await bcrypt.hash(PASSWORD,10);
 // Preflight both registry entries before any writes.
 for(const def of definitions){const existing=await Tenant.findOne({slug:def.slug}).lean();if(existing&&(!reset||existing.name!==def.name||existing.dbName!==databaseName(def.slug)))throw Error("Demo exists or does not match; use --reset only for known demo fixtures.");}
 for(const def of definitions)await seed(def,passwordHash);
 console.log("Sign in: http://localhost:3001/login?institution=demo-alpha or demo-beta");
 console.log("Demo passwords: "+PASSWORD+" (local demo only). See docs/TEST_DATA.md.");
})().catch(error=>{console.error(error.message);process.exitCode=1;}).finally(()=>mongoose.disconnect());
