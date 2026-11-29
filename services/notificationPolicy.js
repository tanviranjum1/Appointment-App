const titles={AutoApproved:"New confirmed appointment",AutoRescheduled:"Appointment time changed",Requested:"New appointment request",Approved:"Appointment approved",Rejected:"Appointment declined",Cancelled:"Appointment cancelled",Completed:"Appointment completed","No-show":"Appointment marked no-show",Rescheduled:"New time requested",Notes:"Meeting summary updated"};
function recipientFor(item,actorId){return String(item.studentUserId)===String(actorId)?item.teacherUserId:item.studentUserId;}
function upcomingWindow(now=new Date()){return { $gte:now,$lte:new Date(+now+24*60*60*1000) };}
function titleFor(event){return titles[event]||"Appointment updated";}
module.exports={recipientFor,upcomingWindow,titleFor};
