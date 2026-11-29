const test=require("node:test"),assert=require("node:assert/strict");
const {recipientFor,upcomingWindow,titleFor}=require("../services/notificationPolicy");
test("notification is delivered to other participant",()=>{const a={studentUserId:"s",teacherUserId:"t"};assert.equal(recipientFor(a,"s"),"t");assert.equal(recipientFor(a,"t"),"s");assert.equal(titleFor("Rescheduled"),"New time requested");});
test("reminder window is next 24 hours",()=>{const now=new Date("2026-01-01T10:00:00Z");assert.deepEqual(upcomingWindow(now),{$gte:now,$lte:new Date("2026-01-02T10:00:00Z")});});
