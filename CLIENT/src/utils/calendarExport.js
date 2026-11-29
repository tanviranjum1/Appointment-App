export const calendarDate=value=>new Date(value).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}Z$/,"Z");
export const escapeText=value=>String(value??"").replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/;/g,"\\;").replace(/,/g,"\\,");
function fold(line){
 let result="",bytes=0;
 for(const char of line){
   const cp=char.codePointAt(0),size=cp<=0x7f?1:cp<=0x7ff?2:cp<=0xffff?3:4;
   if(bytes+size>75){result+="\r\n ";bytes=1;}
   result+=char;bytes+=size;
 }
 return result;
}
export function calendarEligible(a,now=new Date()){return a.status==="Approved"&&new Date(a.end)>now&&Number.isFinite(+new Date(a.start))&&new Date(a.start)<new Date(a.end);}
const title="Campus appointment";
const details="Confirmed teacher–student appointment. Sign in to the appointment application to check current status. This calendar copy does not synchronize automatically.";
export function makeIcs(items,now=new Date()){
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Campus Appointments//Calendar Export//EN","CALSCALE:GREGORIAN","METHOD:PUBLISH"];
 for(const a of items.filter(x=>calendarEligible(x,now))){
   const uid=String(a._id).replace(/[^a-zA-Z0-9-]/g,"");
   if(!uid)continue;
   lines.push("BEGIN:VEVENT","UID:"+uid+"@campus-appointments","DTSTAMP:"+calendarDate(now),"DTSTART:"+calendarDate(a.start),"DTEND:"+calendarDate(a.end),"LAST-MODIFIED:"+calendarDate(a.updatedAt||now),"SUMMARY:"+escapeText(title),"DESCRIPTION:"+escapeText(details),"STATUS:CONFIRMED","CLASS:PRIVATE","END:VEVENT");
 }
 return lines.concat("END:VCALENDAR").map(fold).join("\r\n")+"\r\n";
}
export function googleCalendarUrl(a){
 if(!calendarEligible(a))throw Error("Only current confirmed appointments can be exported");
 const url=new URL("https://calendar.google.com/calendar/render");
 url.searchParams.set("action","TEMPLATE");url.searchParams.set("text",title);url.searchParams.set("dates",calendarDate(a.start)+"/"+calendarDate(a.end));url.searchParams.set("details",details);
 return url.href;
}
export function downloadCalendar(items,name="appointments.ics"){
 const blob=new Blob([makeIcs(items)],{type:"text/calendar;charset=utf-8"}),url=URL.createObjectURL(blob);
 const link=document.createElement("a");link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
