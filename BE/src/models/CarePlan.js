// src/models/CarePlan.js
import mongoose from "mongoose";

const carePlanSchema = new mongoose.Schema(
  {
    customer: { type: String },
    planName: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
    type: { type: String },
    activities: [
      {
        activity: { type: String },
        scheduledDate: { type: Date },
        assignedTo: { type: String },
        status: { type: String },
        notes: { type: String },
      },
    ],
    status: { type: String, default: "active" },
    createdBy: { type: String },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "KEHOACH_CSKH" },
);

const CarePlan = mongoose.model("KEHOACH_CSKH", carePlanSchema);
export default CarePlan;
