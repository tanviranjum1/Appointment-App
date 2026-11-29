const test = require("node:test");
const assert = require("node:assert/strict");
const { transitionAllowed, validSlot } = require("../services/appointmentPolicy");
const now = new Date("2026-01-01T10:00:00Z"), start = new Date("2026-01-01T11:00:00Z"), end = new Date("2026-01-01T12:00:00Z");
test("future slots must have positive duration",()=>{ assert.equal(validSlot(start,end,now),true); assert.equal(validSlot(end,start,now),false); assert.equal(validSlot(now,end,now),false); assert.equal(validSlot(new Date("bad"),end,now),false); });
test("students cannot approve their own requests",()=>{ assert.equal(transitionAllowed("student","Submitted","Approved",start,end,now),false); assert.equal(transitionAllowed("student","Submitted","Cancelled",start,end,now),true); });
test("teacher approves future requests only",()=>{ assert.equal(transitionAllowed("teacher","Submitted","Approved",start,end,now),true); assert.equal(transitionAllowed("teacher","Submitted","Approved",start,end,end),false); });
test("completion and no-show require elapsed slot",()=>{ for(const status of ["Completed","No-show"]){assert.equal(transitionAllowed("teacher","Approved",status,start,end,now),false);assert.equal(transitionAllowed("teacher","Approved",status,start,end,end),true);} });
test("terminal states cannot reopen; admin is read-only",()=>{assert.equal(transitionAllowed("teacher","Rejected","Approved",start,end,now),false);assert.equal(transitionAllowed("admin","Submitted","Approved",start,end,now),false);});
