const crypto=require("node:crypto");
const {currentTenant}=require("./tenantContext");
const {runActiveTenants}=require("./tenantRegistry");
const EmailJob=require("../model/EmailJob");
const User=require("../model/User");
const Appointment=require("../model/Appointment");
const {getSettings}=require("./institutionSettings");
const {EVENTS,configured,reminderKey,buildPayload}=require("./emailPolicy");
const maxAttempts=5;
async function enqueue({id,recipient,item,event},session=null){
 const now=new Date();
 await EmailJob.updateOne({_id:id},{$setOnInsert:{recipient,appointmentId:item._id,event,appointmentStart:item.start,status:"pending",attempts:0,nextAttempt:now,expiresAt:new Date(+now+12*3600000)}},{upsert:true,session});
}
async function enqueueEvent(notification,item,session){
 if(!configured()||!EVENTS.has(notification.event))return;
 const settings=await getSettings(session);
 if(!settings.emailNotifications)return;
 const recipients=[notification.recipient];
 if(["Approved","AutoApproved","Cancelled","Rescheduled","AutoRescheduled"].includes(notification.event)){
   for(const id of [item.teacherUserId,item.studentUserId])if(!recipients.some(r=>String(r)===String(id)))recipients.push(id);
 }
 for(const recipient of recipients)await enqueue({id:"event/"+notification._id+"/"+recipient,recipient,item,event:notification.event},session);
}
async function queueReminders(settings,now=new Date()){
 if(!settings.emailReminderMinutes)return;
 const meetings=Appointment.find({status:"Approved",start:{$gt:now,$lte:new Date(+now+settings.emailReminderMinutes*60000)}}).select("start studentUserId teacherUserId").lean().cursor();
 for await(const item of meetings){
   for(const recipient of [item.studentUserId,item.teacherUserId])await enqueue({id:reminderKey(item,recipient),recipient,item,event:"Reminder"});
 }
}
async function deliverOne(settings,send=sendResend,now=new Date()){
 const token=crypto.randomUUID();
 const job=await EmailJob.findOneAndUpdate({expiresAt:{$gt:now},attempts:{$lt:maxAttempts},$or:[{status:"pending",nextAttempt:{$lte:now}},{status:"sending",leaseUntil:{$lte:now}}]},{$set:{status:"sending",leaseUntil:new Date(+now+120000),leaseToken:token},$inc:{attempts:1}},{new:true,sort:{nextAttempt:1}}).select("+payload");
 if(!job)return false;
 const finish=async fields=>EmailJob.updateOne({_id:job._id,leaseToken:token},{$set:fields,$unset:{leaseToken:1,leaseUntil:1}});
 try{
   const user=await User.findById(job.recipient).select("email role isRegistered").lean();
   const item=await Appointment.findById(job.appointmentId).select("studentUserId teacherUserId status start").lean();
   if(!user||!item||![item.studentUserId,item.teacherUserId].some(id=>String(id)===String(job.recipient))||settings.requireAccountApproval&&!user.isRegistered||
     job.event==="Reminder"&&(!settings.emailReminderMinutes||item.status!=="Approved"||+new Date(item.start)!==+new Date(job.appointmentStart)||new Date(item.start)<=new Date())){
     await finish({status:"skipped"});return true;
   }
   // Freeze the payload before the first send so every retry uses the same idempotency key and body.
   if(!job.payload){
     job.payload=buildPayload(job,user,settings);
     const saved=await EmailJob.updateOne({_id:job._id,leaseToken:token},{$set:{payload:job.payload}});
     if(!saved.matchedCount)return true;
   }
   if(job.payload.to[0]!==user.email){await finish({status:"skipped"});return true;}
   const providerId=await send(job.payload,job._id);
   await finish({status:"sent",providerId,lastError:""});
 }catch(error){
   const terminal=job.attempts>=maxAttempts||error.permanent===true;
   await finish({status:terminal?"failed":"pending",nextAttempt:new Date(Date.now()+Math.min(60,2**job.attempts)*60000),lastError:error.safeCode||"delivery_error"});
 }
 return true;
}
async function sendResend(payload,key){
 const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+process.env.RESEND_API_KEY,"Content-Type":"application/json","Idempotency-Key":crypto.createHash("sha256").update(currentTenant().slug+"/"+key).digest("hex")},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
 if(!response.ok){const error=new Error("Email provider rejected request");error.safeCode="http_"+response.status;error.permanent=response.status>=400&&response.status<500&&![408,409,429].includes(response.status);throw error;}
 const result=await response.json();if(!result.id)throw Error("Invalid provider response");return result.id;
}
async function runTick(){
 const settings=await getSettings();
 if(!settings.emailNotifications)return;
 await queueReminders(settings);
 await EmailJob.updateMany({status:"sending",leaseUntil:{$lte:new Date()},attempts:{$gte:maxAttempts}},{$set:{status:"failed",lastError:"attempt_limit"}});
 for(let i=0;i<20;i++)if(!await deliverOne(settings))break;
}
function startEmailWorker(){
 if(!configured())return;
 let busy=false;
 const tick=async()=>{if(busy)return;busy=true;try{await runActiveTenants(runTick);}catch{console.error("Appointment email worker tick failed");}finally{busy=false;}};
 tick();const timer=setInterval(tick,60000);timer.unref();return timer;
}
module.exports={enqueue,enqueueEvent,queueReminders,deliverOne,runTick,startEmailWorker};
