import {csvCell,reportCsv} from "./reportExport";
test("CSV escaping and formula neutralization",()=>{
 expect(csvCell('A,"B"')).toBe('"A,""B"""');
 expect(csvCell(" =SUM(A1:A2)")).toBe('"\' =SUM(A1:A2)"');
 expect(csvCell("@unsafe")).toBe('"\'@unsafe"');
 expect(reportCsv([{teacherName:"Teacher",studentName:"Student",courseTitle:"Math",start:"2026-01-01T09:00:00Z",end:"2026-01-01T09:30:00Z",status:"Submitted"}])).toContain('"Pending"');
});
