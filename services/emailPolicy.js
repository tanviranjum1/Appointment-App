const {currentTenant}=require("./tenantContext");
const EVENTS=new Set(["Requested","Approved","AutoApproved","Rejected","Cancelled","Rescheduled","AutoRescheduled"]);
function configured(env=process.env){return env.EMAIL_WORKER_ENABLED==="true"&&Boolean(env.RESEND_API_KEY&&env.EMAIL_FROM&&env.APP_PUBLIC_URL);}
function reminderKey(a,user){return "reminder/"+a._id+"/"+new Date(a.start).toISOString()+"/"+user;}
function buildPayload(job,user,settings,env=process.env){
 const url=new URL(env.APP_PUBLIC_URL);if(!["https:","http:"].includes(url.protocol)||url.username||url.password)throw Error("Invalid APP_PUBLIC_URL");
 const link=new URL("appointments",url.href.replace(/\/?$/,"/"));link.searchParams.set("appointment",String(job.appointmentId));
 if(currentTenant().slug!=="default")link.searchParams.set("institution",currentTenant().slug);
 const labels={Requested:"New appointment request",Approved:"Appointment confirmed",AutoApproved:"Appointment confirmed",Rejected:"Appointment declined",Cancelled:"Appointment cancelled",Rescheduled:"Appointment rescheduling requested",AutoRescheduled:"Appointment time changed",Reminder:"Upcoming appointment reminder"};
 const subject=labels[job.event]||"Appointment update";
 const time=new Intl.DateTimeFormat("en-GB",{timeZone:settings.timeZone,dateStyle:"full",timeStyle:"short"}).format(new Date(job.appointmentStart));
 return {from:env.EMAIL_FROM,to:[user.email],subject,text:subject+"\nScheduled time: "+time+" ("+settings.timeZone+")\nSign in to view the current appointment status: "+link.href+"\nThis is an automated appointment notification."};
}
module.exports={EVENTS,configured,reminderKey,buildPayload};
