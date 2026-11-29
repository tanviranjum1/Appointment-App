const ACTIVE = ["Submitted", "Approved"];
function transitionAllowed(role, current, next, start, end, now = new Date()) {
  if (role === "student") return ACTIVE.includes(current) && next === "Cancelled" && start > now;
  if (role !== "teacher") return false;
  if (current === "Submitted") return next === "Rejected" || (next === "Approved" && start > now);
  if (current === "Approved") return next === "Cancelled" || (["Completed", "No-show"].includes(next) && end <= now);
  return false;
}
function validSlot(start, end, now = new Date()) {
  return Number.isFinite(+start) && Number.isFinite(+end) && start > now && end > start;
}
module.exports = { ACTIVE, transitionAllowed, validSlot };
