const mongoose = require("mongoose");
const User = require("./User");

const Schema = mongoose.Schema;

const appointmentSchema = new Schema(
  {
    agenda: {
      type: String,
      required: true,
    },
    courseTitle: {
      type: String,
      required: true,
    },
    start: { type: Date, required: true },
    end: { type: Date, required: true },
    studentUserId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    studentId: {
      type: String,
    },
    teacherUserId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "User",
    },
    meetingSummary: { type: String, maxlength: 2000, default: "" },
    followUp: { type: String, maxlength: 1000, default: "" },
    notesUpdatedAt: Date,
    slotId: { type: mongoose.Schema.Types.ObjectId },
    history: [{ status: String, at: Date, by: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, action: String, previousStart: Date, previousEnd: Date, newStart: Date, newEnd: Date }],
    status: {
      type: String,
      required: true,
      enum: ["Submitted", "Approved", "Rejected", "Cancelled", "Completed", "No-show"],
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ start: 1 });
appointmentSchema.index({ studentUserId: 1, status: 1, start: 1 });
appointmentSchema.index({ teacherUserId: 1, status: 1, start: 1 });

module.exports = require("../services/tenantContext").tenantModel("Appointment", appointmentSchema);
