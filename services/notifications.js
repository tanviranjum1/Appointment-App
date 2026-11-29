const Notification=require("../model/Notification");
const {enqueueEvent}=require("./emailQueue");
const {recipientFor,titleFor}=require("./notificationPolicy");
async function notify(item,actorId,event,session){
  const [notification]=await Notification.create([{recipient:recipientFor(item,actorId),appointmentId:item._id,event,title:titleFor(event),courseTitle:item.courseTitle,appointmentStart:item.start}],{session});
  await enqueueEvent(notification,item,session);
}
module.exports={notify};
