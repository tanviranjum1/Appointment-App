const test=require("node:test"),assert=require("node:assert/strict");
const {parseRange,summarize}=require("../services/reportPolicy");
test("report counts and rates use explicit denominators",()=>{
 const rows=["Completed","No-show","Cancelled","Submitted"].map(status=>({status,teacherId:"t",teacherName:"Teacher",studentId:"s",studentName:"Student",courseTitle:"Math"}));
 const report=summarize(rows);assert.equal(report.totals.total,4);assert.equal(report.completionRate,25);assert.equal(report.attendanceRate,50);assert.equal(report.cancellationRate,25);assert.equal(report.teachers[0].total,4);assert.equal(summarize([]).attendanceRate,null);
});
test("range requires explicit timezone and bounded ordered dates",()=>{
 assert.equal(parseRange("2026-01-01T00:00:00Z","2026-02-01T00:00:00Z").start.toISOString(),"2026-01-01T00:00:00.000Z");assert.throws(()=>parseRange("2026-01-01","2026-02-01"));assert.throws(()=>parseRange("2026-02-01T00:00:00Z","2026-01-01T00:00:00Z"));assert.throws(()=>parseRange("2026-01-01T00:00:00Z","2028-01-01T00:00:00Z"));
});
