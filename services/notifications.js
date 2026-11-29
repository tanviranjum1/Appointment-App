const Notification=require("../model/Notification");
const {recipientFor,titleFor}=require("./notificationPolicy");
async function notify(item,actorId,event,session){
  await Notification.create([{recipient:recipientFor(item,actorId),appointmentId:item._id,event,title:titleFor(event),courseTitle:item.courseTitle,appointmentStart:item.start}],{session});
}
module.exports={notify};
