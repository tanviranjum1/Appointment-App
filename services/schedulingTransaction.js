const mongoose = require("mongoose");
const User = require("../model/User");
class SchedulingError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const reject = (status, message) => { throw new SchedulingError(status, message); };
async function transaction(work) {
  try { return await mongoose.connection.transaction(work); }
  catch (error) {
    if (error.code === 20 || error.codeName === "IllegalOperation")
      reject(503, "Scheduling requires a MongoDB replica set. Contact the administrator.");
    throw error;
  }
}
// A write on the same student document serializes concurrent reservations even
// when the requests concern different teachers.
async function lockUser(id, role, session) {
  const result = await User.updateOne({ _id: id, role }, { $inc: { schedulingVersion: 1 } }, { session, timestamps: false });
  if (!result.matchedCount) reject(403, "Account no longer has scheduling access");
}
module.exports = { transaction, lockUser, reject, SchedulingError };
