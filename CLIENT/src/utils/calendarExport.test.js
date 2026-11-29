import {calendarDate,escapeText,makeIcs,calendarEligible} from "./calendarExport";
const now=new Date("2026-01-01T00:00:00Z"),a={_id:"abc",start:"2026-01-02T09:00:00+06:00",end:"2026-01-02T09:30:00+06:00",status:"Approved",agenda:"private agenda",courseTitle:"private course",updatedAt:now};
test("calendar exports use UTC, stable IDs and exclude private details",()=>{
 const ics=makeIcs([a,{...a,_id:"cancelled",status:"Cancelled"}],now);
 expect(calendarDate(a.start)).toBe("20260102T030000Z");
 expect(ics).toContain("UID:abc@campus-appointments\r\n");expect(ics).toContain("DTEND:20260102T033000Z");
 expect(ics).not.toContain("private agenda");expect(ics).not.toContain("private course");expect(ics).not.toContain("UID:cancelled");
 expect(ics.split("\r\n").every(l=>l.length<=75)).toBe(true);
 expect(calendarEligible({...a,status:"Submitted"},now)).toBe(false);
 expect(escapeText("a,b;c\n")).toBe("a\\,b\\;c\\n");
});
