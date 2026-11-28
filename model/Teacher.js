const mongoose = require("mongoose");
const User = require("./User");

const teacherSchema = mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      sparse: true,
    },
    courses: [
      {
        courseTitle: { type: String, required: true },
        department: { type: String, required: true },
      },
    ],
    availability: [
      {
        from: { type: Date, required: true },
        to: { type: Date, required: true },
        isBooked: { type: Boolean, default: false },
      },
    ],
    calendarAvailability: [
      {
        title: { type: String, required: true },
        start: { type: Date, required: true },
        end: { type: Date, required: true },
        dayOfWeek: { type: String },
        isRecurring: { type: Boolean, default: false },
        notes: { type: String },
        color: { type: String, default: '#1976d2' },
      },
    ],
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Teacher", teacherSchema);

