const test=require("node:test");
const assert=require("node:assert/strict");
const {normalizeSlots}=require("../services/availabilityPolicy");
const now=new Date("2026-01-01T09:00:00Z");
const a={from:"2026-01-02T09:00:00Z",to:"2026-01-02T10:00:00Z"};
test("normalizes and sorts an availability batch",()=>{const b={from:"2026-01-02T10:00:00Z",to:"2026-01-02T11:00:00Z"};assert.deepEqual(normalizeSlots([b,a],now).map(s=>s.from.toISOString()),["2026-01-02T09:00:00.000Z","2026-01-02T10:00:00.000Z"]);});
test("rejects overlaps, invalid ranges, past dates and unbounded batches",()=>{assert.throws(()=>normalizeSlots([a,a],now),/overlap/);assert.throws(()=>normalizeSlots([{from:a.to,to:a.from}],now));assert.throws(()=>normalizeSlots([a],new Date(a.from)));assert.throws(()=>normalizeSlots(Array(13).fill(a),now));assert.throws(()=>normalizeSlots([{from:"2026-01-02T09:00",to:a.to}],now),/time zones/);});
