const defaults={name:"Campus Appointments",contactEmail:"",logoUrl:"",timeZone:"Asia/Dhaka",enforceOfficeHours:false,workingDays:[0,1,2,3,4,5,6],officeStart:"09:00",officeEnd:"17:00",holidays:[],defaultDuration:30,maxAdvanceDays:0,minNoticeMinutes:0,cancelNoticeMinutes:0,maxActiveBookings:0,requireTeacherApproval:true,requireAccountApproval:false,emailNotifications:false,emailReminderMinutes:0};
const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
function validDate(value){return typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(+new Date(value+"T00:00:00Z"))&&new Date(value+"T00:00:00Z").toISOString().slice(0,10)===value;}
function normalizeSettings(input){
  if(!input||typeof input!=="object"||Array.isArray(input))throw Error("Invalid settings");
  const s={...defaults};for(const k of Object.keys(defaults))if(Object.hasOwn(input,k))s[k]=input[k];
  for(const k of ["name","contactEmail","logoUrl","timeZone"])if(typeof s[k]!=="string")throw Error("Invalid institution information");else s[k]=s[k].trim();
  if(!s.name||s.name.length>120||s.contactEmail.length>254||s.contactEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.contactEmail))throw Error("Enter a valid institution name and email");
  if(s.logoUrl){let url;try{url=new URL(s.logoUrl);}catch{throw Error("Logo must use a valid HTTPS URL");}if(url.protocol!=="https:"||url.username||url.password||s.logoUrl.length>1000)throw Error("Logo must use a valid HTTPS URL");}
  try{new Intl.DateTimeFormat("en",{timeZone:s.timeZone});}catch{throw Error("Enter a valid IANA time zone, e.g. Asia/Dhaka");}
  for(const k of ["enforceOfficeHours","requireTeacherApproval","requireAccountApproval","emailNotifications"])if(typeof s[k]!=="boolean")throw Error("Invalid switch value");
  if(!Array.isArray(s.workingDays)||!s.workingDays.length||s.workingDays.some(d=>!Number.isInteger(d)||d<0||d>6))throw Error("Select at least one working day");
  s.workingDays=[...new Set(s.workingDays)].sort();
  if(!time.test(s.officeStart)||!time.test(s.officeEnd)||s.officeStart>=s.officeEnd)throw Error("Office hours must have a valid start and later end");
  if(!Array.isArray(s.holidays)||s.holidays.length>366||s.holidays.some(d=>!validDate(d)))throw Error("Enter valid holiday dates (maximum 366)");
  s.holidays=[...new Set(s.holidays)].sort();
  for(const [k,min,max] of [["defaultDuration",5,480],["maxAdvanceDays",0,365],["minNoticeMinutes",0,10080],["cancelNoticeMinutes",0,10080],["maxActiveBookings",0,100],["emailReminderMinutes",0,1440]])if(!Number.isInteger(s[k])||s[k]<min||s[k]>max)throw Error("Invalid "+k+" (range "+min+"–"+max+")");
  return s;
}
function localParts(date,zone){
  const parts=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23",weekday:"short"}).formatToParts(date).map(p=>[p.type,p.value]));
  return {date:parts.year+"-"+parts.month+"-"+parts.day,time:parts.hour+":"+parts.minute,day:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(parts.weekday)};
}
function slotViolation(from,to,s,now=new Date(),booking=true){
  if(!Number.isFinite(+from)||!Number.isFinite(+to)||from<=now||to<=from)return "Choose a future appointment time";
  const start=localParts(from,s.timeZone),end=localParts(to,s.timeZone);
  // A slot ending at midnight does not occupy the next date.
  const last=localParts(new Date(+to-1),s.timeZone);
  let date=start.date;
  while(date<=last.date){if(s.holidays.includes(date))return "This date is an institutional holiday";date=new Date(+new Date(date+"T00:00:00Z")+86400000).toISOString().slice(0,10);}
  if(s.enforceOfficeHours&&(!s.workingDays.includes(start.day)||start.date!==end.date||start.time<s.officeStart||end.time>s.officeEnd))return "This slot is outside institutional working hours";
  if(booking&&s.maxAdvanceDays&&from-now>s.maxAdvanceDays*86400000)return "This slot is outside the advance booking window";
  if(booking&&from-now<s.minNoticeMinutes*60000)return "This slot is too close to the appointment time";
  return null;
}
function cancellationViolation(start,s,now=new Date()){return s.cancelNoticeMinutes&&start-now<s.cancelNoticeMinutes*60000?"The minimum cancellation or rescheduling notice has not been met":null;}
module.exports={defaults,normalizeSettings,slotViolation,cancellationViolation,localParts};
