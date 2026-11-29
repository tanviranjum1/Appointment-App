const { validSlot } = require("./appointmentPolicy");
const MAX_BATCH = 12;
function normalizeSlots(input, now = new Date()) {
  if (!Array.isArray(input) || !input.length || input.length > MAX_BATCH) throw new Error("Publish 1 to 12 slots at a time");
  const slots=input.map(s=>{
    if (!s || typeof s.from !== "string" || typeof s.to !== "string" || !/(Z|[+-]\d\d:\d\d)$/.test(s.from) || !/(Z|[+-]\d\d:\d\d)$/.test(s.to)) throw new Error("Use dates with explicit time zones");
    const from=new Date(s.from),to=new Date(s.to);
    if (!validSlot(from,to,now)) throw new Error("Each slot must start in the future and end after it starts");
    if (to-from>8*3600000) throw new Error("A slot may be at most eight hours");
    return {from,to,isBooked:false};
  }).sort((a,b)=>a.from-b.from);
  if(slots.some((s,i)=>i>0 && slots[i-1].to>s.from)) throw new Error("New slots overlap each other");
  return slots;
}
module.exports={normalizeSlots,MAX_BATCH};
