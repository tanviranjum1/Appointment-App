const {test,before,after}=require("node:test");
const assert=require("node:assert/strict");
const mongoose=require("mongoose");
const jwt=require("jsonwebtoken");
const User=require("../model/User");
const Teacher=require("../model/Teacher");
const Appointment=require("../model/Appointment");
const Notification=require("../model/Notification");
const EmailJob=require("../model/EmailJob");
const Tenant=require("../model/Tenant");
const {initialize}=require("../services/tenantContext");
const {databaseName}=require("../services/tenantRegistry");
process.env.JWT_SECRET="integration-only-secret-never-use-in-production";
const app=require("../server");
let server,base;
const uri=process.env.TEST_MONGO_URI;
before(async()=>{
  if(!uri) throw new Error("Set TEST_MONGO_URI to a disposable replica-set database ending in _test");
  await mongoose.connect(uri);
  if(!mongoose.connection.name.endsWith("_test"))throw new Error("Refusing to test on a non-test database");
  await mongoose.connection.dropDatabase();
  await Promise.all([initialize(),Tenant.init()]);
  await new Promise(resolve=>{server=app.listen(0,"127.0.0.1",resolve);});
  base="http://127.0.0.1:"+server.address().port+"/api";
});
after(async()=>{if(server)await new Promise(resolve=>server.close(resolve));if(mongoose.connection.readyState===1&&mongoose.connection.name.endsWith("_test")){for(const slug of ["test-alpha","test-beta"]){await mongoose.connection.useDb(databaseName(slug),{useCache:true}).dropDatabase();}await mongoose.connection.dropDatabase();}await mongoose.disconnect();});
const req=async (method,path,user,body)=>{
  const response=await fetch(base+path,{method,headers:{"Content-Type":"application/json",...(user?{Authorization:"Bearer "+jwt.sign({id:user._id},process.env.JWT_SECRET)}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,data:await response.json()};
};
async function account(role,n){return User.create({name:role+n,email:role+n+"@example.test",password:"test-only",role,isRegistered:true});}
test("concurrent booking, access controls, atomic reschedule and cancellation",async()=>{
  const [student,other,t1,t2]=await Promise.all([account("student",1),account("student",2),account("teacher",1),account("teacher",2)]);
  const start=new Date(Date.now()+86400000),end=new Date(+start+1800000),later=new Date(+start+3600000),laterEnd=new Date(+later+1800000);
  const [p1,p2]=await Promise.all([Teacher.create({userId:t1._id,courses:[{courseTitle:"Math",department:"Science"}],availability:[{from:start,to:end},{from:later,to:laterEnd}]}),Teacher.create({userId:t2._id,courses:[{courseTitle:"Math",department:"Science"}],availability:[{from:start,to:end},{from:later,to:laterEnd}]})]);
  const book=(s,t,slot)=>req("POST","/appointments",s,{teacherUserId:t.id,slotId:slot.id,courseTitle:"Math",agenda:"Test"});
  const responses=await Promise.all([book(student,t1,p1.availability[0]),book(student,t2,p2.availability[0])]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[201,409]);
  const winner=responses.find(r=>r.status===201).data;
  assert.equal(await Appointment.countDocuments({studentUserId:student._id}),1);
  assert.match(String(winner._id),/^[a-f0-9]{24}$/,"booking API must return the persisted appointment ID");
  const storedWinner=await Appointment.findById(winner._id);
  assert.ok(storedWinner,"booking response must refer to a persisted appointment");
  assert.equal(String(storedWinner.teacherUserId),String(winner.teacherUserId));
  const winningTeacher=String(storedWinner.teacherUserId)===String(t1._id)?t1:t2;
  const winningProfile=String(winningTeacher._id)===String(t1._id)?p1:p2;
  const beforeConflict=await Teacher.findById(winningProfile._id);
  assert.equal(beforeConflict.availability[0].isBooked,true);
  assert.equal(String(beforeConflict.availability[0].reservationId),String(winner._id));
  const inbox=await req("GET","/notifications",winningTeacher);
  assert.equal(inbox.data.unread,1);assert.equal(inbox.data.items[0].event,"Requested");
  assert.equal((await req("PATCH","/notifications/"+inbox.data.items[0]._id+"/read",other)).status,404);
  assert.equal((await req("PATCH","/notifications/"+inbox.data.items[0]._id+"/read",winningTeacher)).status,200);
  assert.equal((await book(other,winningTeacher,winningProfile.availability[0])).status,409);
  assert.equal((await req("GET","/appointments/"+winner._id,other)).status,404);
  assert.equal((await req("GET","/appointments",null)).status,401);
  assert.equal((await req("PATCH","/appointments/"+winner._id,student,{status:"Approved"})).status,409);
  assert.equal((await req("PATCH","/appointments/"+winner._id,winningTeacher,{status:"Approved"})).status,200);
  assert.equal((await req("GET","/notifications",student)).data.items[0].event,"Approved");
  {
    const moved=await req("PATCH","/appointments/"+winner._id+"/reschedule",student,{slotId:winningProfile.availability[1].id});
    assert.equal(moved.status,200,JSON.stringify(moved.data));assert.equal(moved.data.status,"Submitted");
    assert.equal(moved.data._id,winner._id);
    const profile=await Teacher.findById(winningProfile._id);assert.equal(profile.availability[0].isBooked,false);assert.equal(profile.availability[1].isBooked,true);
  }
  assert.equal((await req("PATCH","/appointments/"+winner._id,student,{status:"Cancelled"})).status,200);
  const profile=await Teacher.findById(winningProfile._id);assert.equal(profile.availability.some(s=>s.isBooked),false);
});
test("availability batch is all-or-nothing",async()=>{
  const teacher=await account("teacher",3);
  const start=new Date(Date.now()+86400000),end=new Date(+start+1800000);
  const slot={from:start.toISOString(),to:end.toISOString()};
  assert.equal((await req("PUT","/teachers/profile/availability",teacher,{slots:[slot]})).status,200);
  const next={from:new Date(+start+86400000).toISOString(),to:new Date(+end+86400000).toISOString()};
  assert.equal((await req("PUT","/teachers/profile/availability",teacher,{slots:[next,slot]})).status,409);
  assert.equal((await Teacher.findOne({userId:teacher._id})).availability.length,1);
});

test("meeting outcomes and shared notes are restricted to the assigned teacher",async()=>{
  const [student,teacher,other]=await Promise.all([account("student",4),account("teacher",4),account("teacher",5)]);
  const start=new Date(Date.now()-7200000),end=new Date(Date.now()-3600000);
  const a=await Appointment.create({studentUserId:student._id,teacherUserId:teacher._id,courseTitle:"Science",agenda:"Review",start,end,status:"Approved"});
  const notes={meetingSummary:"Reviewed assignment",followUp:"Submit revised work"};
  assert.equal((await req("PATCH","/appointments/"+a.id+"/notes",teacher,notes)).status,409);
  assert.equal((await req("PATCH","/appointments/"+a.id,null,{status:"Completed"})).status,401);
  assert.equal((await req("PATCH","/appointments/"+a.id,teacher,{status:"Completed"})).status,200);
  assert.equal((await req("PATCH","/appointments/"+a.id+"/notes",student,notes)).status,403);
  assert.equal((await req("PATCH","/appointments/"+a.id+"/notes",other,notes)).status,404);
  assert.equal((await req("PATCH","/appointments/"+a.id+"/notes",teacher,notes)).status,200);
  assert.equal((await req("GET","/appointments/"+a.id,student)).data.followUp,notes.followUp);
  assert.ok((await req("GET","/notifications",student)).data.items.some(n=>n.event==="Notes"));
});

test("reports are scoped to participants and omit confidential notes",async()=>{
 const [student,other,teacher,admin]=await Promise.all([account("student",7),account("student",8),account("teacher",7),account("admin",7)]);
 const start=new Date("2025-06-15T09:00:00Z"),end=new Date("2025-06-15T09:30:00Z");
 await Appointment.create([{studentUserId:student._id,teacherUserId:teacher._id,courseTitle:"Math",agenda:"Sensitive",meetingSummary:"Private detail",start,end,status:"Completed"},{studentUserId:other._id,teacherUserId:teacher._id,courseTitle:"Math",agenda:"Other",start,end,status:"No-show"}]);
 const path="/reports/appointments?from=2025-06-01T00:00:00Z&to=2025-07-01T00:00:00Z";
 const own=await req("GET",path,student);assert.equal(own.status,200);assert.equal(own.data.totals.total,1);assert.equal(own.data.rows[0].agenda,undefined);assert.equal(own.data.rows[0].meetingSummary,undefined);
 assert.equal((await req("GET",path+"&studentId="+other.id,student)).status,403);
 const t=await req("GET",path,teacher);assert.equal(t.data.totals.total,2);assert.equal(t.data.attendanceRate,50);
 assert.equal((await req("GET",path,admin)).data.totals.total,2);
 assert.equal((await req("GET",path+"&status=Completed",admin)).data.totals.total,1);
 assert.equal((await req("GET",path,null)).status,401);
});

test("institution settings are admin-only and restrict booking and unapproved accounts",async()=>{
 const {defaults,localParts}=require("../services/institutionPolicy");
 const [admin,teacher,student]=await Promise.all([account("admin",10),account("teacher",10),account("student",10)]);
 const start=new Date(Date.now()+86400000),end=new Date(+start+1800000);
 const p=await Teacher.create({userId:teacher._id,courses:[{courseTitle:"Math",department:"Science"}],availability:[{from:start,to:end}]});
 const policy={...defaults,holidays:[localParts(start,defaults.timeZone).date],requireAccountApproval:true};
 assert.equal((await req("PUT","/settings",teacher,policy)).status,403);
 assert.equal((await req("PUT","/settings",admin,policy)).status,200);
 const book=()=>req("POST","/appointments",student,{teacherUserId:teacher.id,slotId:p.availability[0].id,courseTitle:"Math",agenda:"Test"});
 assert.equal((await book()).status,409);
 const signup=await req("POST","/users",null,{name:"New teacher",email:"pending@example.test",password:"testpassword",role:"teacher"});
 assert.equal(signup.status,201);assert.equal(signup.data.pendingApproval,true);assert.equal(signup.data.token,undefined);
 assert.equal((await req("POST","/users/login",null,{email:"pending@example.test",password:"testpassword"})).status,403);
 const pending=await User.findById(signup.data._id);
 assert.equal((await req("GET","/appointments",pending)).status,403);
 assert.equal((await req("PATCH","/users/admin-registeruser",admin,{id:pending.id})).status,200);
 assert.equal((await req("POST","/users/login",null,{email:"pending@example.test",password:"testpassword"})).status,200);
 await req("PUT","/settings",admin,{...defaults,requireTeacherApproval:false,maxActiveBookings:1});
 const booked=await book();assert.equal(booked.status,201,JSON.stringify(booked.data));assert.equal(booked.data.status,"Approved");
 assert.equal((await book()).status,409);
 await req("PUT","/settings",admin,defaults);
});

test("email reminder queue is deduplicated and skips stale appointments",async()=>{
 const {defaults}=require("../services/institutionPolicy"),{queueReminders,deliverOne}=require("../services/emailQueue");
 const student=await account("student",12),teacher=await account("teacher",12);
 const start=new Date(Date.now()+1800000),end=new Date(+start+1800000);
 const a=await Appointment.create({studentUserId:student._id,teacherUserId:teacher._id,courseTitle:"Math",agenda:"Private",start,end,status:"Approved"});
 const settings={...defaults,emailNotifications:true,emailReminderMinutes:60};
 await queueReminders(settings);await queueReminders(settings);
 assert.equal(await EmailJob.countDocuments({appointmentId:a._id}),2);
 const old={EMAIL_FROM:process.env.EMAIL_FROM,APP_PUBLIC_URL:process.env.APP_PUBLIC_URL};process.env.EMAIL_FROM="sender@example.test";process.env.APP_PUBLIC_URL="https://example.test/";
 try{
  let sent=0;await deliverOne(settings,async(payload,key)=>{assert.ok(key.startsWith("reminder/"));assert.doesNotMatch(payload.text,/Private/);sent++;return "test-provider-id";});
  assert.equal(sent,1);await Appointment.updateOne({_id:a._id},{$set:{status:"Cancelled"}});
  await deliverOne(settings,async()=>{throw new Error("must not send");});
  assert.equal(await EmailJob.countDocuments({appointmentId:a._id,status:"sent"}),1);assert.equal(await EmailJob.countDocuments({appointmentId:a._id,status:"skipped"}),1);
 }finally{for(const [key,value] of Object.entries(old)){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
});

test("named institutions isolate users, settings, bookings and tokens; enforce quota and suspension",async()=>{
 const secret="test-platform-key-longer-than-thirty-two-characters";
 process.env.PLATFORM_ADMIN_KEY=secret;
 const call=async(method,path,body,slug="default",token)=>{
  const response=await fetch(base+path,{method,headers:{"Content-Type":"application/json","X-Institution-Slug":slug,...(token?{Authorization:"Bearer "+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
  return {status:response.status,data:await response.json()};
 };
 const provision=(slug,name)=>call("POST","/platform/institutions",{slug,name,adminName:"Local Admin",adminEmail:"same@example.test",adminPassword:"test-password-123",maxUsers:2},"default",secret);
 try{
  assert.equal((await call("GET","/platform/institutions")).status,401);
  assert.equal((await provision("test-alpha","Alpha")).status,201);
  assert.equal((await provision("test-beta","Beta")).status,201);
  const login=slug=>call("POST","/users/login",{email:"same@example.test",password:"test-password-123"},slug);
  const [alpha,beta]=await Promise.all([login("test-alpha"),login("test-beta")]);
  assert.equal(alpha.status,200);assert.equal(beta.status,200);
  assert.equal(alpha.data.institution,"test-alpha");assert.equal(beta.data.institution,"test-beta");
  assert.equal((await call("GET","/appointments",null,"test-beta",alpha.data.token)).status,401);
  assert.equal((await call("GET","/platform/institutions",null,"default",alpha.data.token)).status,401);
  assert.equal((await call("GET","/settings",null,"test-alpha")).data.name,"Alpha");
  assert.equal((await call("GET","/settings",null,"test-beta")).data.name,"Beta");
  const mk=(email)=>({name:"Teacher",email,password:"test-password",role:"teacher"});
  const concurrent=await Promise.all(["one@example.test","two@example.test"].map(email=>call("POST","/users/admin-create",mk(email),"test-alpha",alpha.data.token)));
  assert.deepEqual(concurrent.map(r=>r.status).sort(),[201,409]);
  const aUsers=await call("POST","/users/list",{role:""},"test-alpha",alpha.data.token),bUsers=await call("POST","/users/list",{role:""},"test-beta",beta.data.token);
  assert.equal(aUsers.data.length,2);assert.equal(bUsers.data.length,1);
  const teacher=concurrent.find(r=>r.status===201).data;
  assert.equal((await call("GET","/users/"+teacher._id,null,"test-beta",beta.data.token)).data,null);
  const aDb=mongoose.connection.useDb(databaseName("test-alpha"),{useCache:true});
  const start=new Date(Date.now()+86400000);
  const created=await aDb.models.Appointment.create({teacherUserId:teacher._id,studentUserId:alpha.data._id,courseTitle:"Alpha only",agenda:"Private",start,end:new Date(+start+1800000),status:"Approved"});
  const [aAppointments,bAppointments]=await Promise.all([call("GET","/appointments",null,"test-alpha",alpha.data.token),call("GET","/appointments",null,"test-beta",beta.data.token)]);
  assert.equal(aAppointments.data.length,1);assert.equal(aAppointments.data[0].teacherUserId.name,"Teacher");assert.equal(bAppointments.data.length,0);
  assert.equal((await call("GET","/appointments/"+created.id,null,"test-beta",beta.data.token)).status,404);
  assert.equal((await call("GET","/reports/appointments?from="+encodeURIComponent(new Date(+start-3600000).toISOString())+"&to="+encodeURIComponent(new Date(+start+3600000).toISOString()),null,"test-beta",beta.data.token)).data.totals.total,0);
  assert.equal((await call("PATCH","/platform/institutions/test-alpha",{status:"suspended",plan:"starter",maxUsers:2},"default",secret)).status,200);
  assert.equal((await call("GET","/appointments",null,"test-alpha",alpha.data.token)).status,403);
  assert.equal((await call("GET","/appointments",null,"test-beta",beta.data.token)).status,200);
 }finally{delete process.env.PLATFORM_ADMIN_KEY;}
});
