// src/models/GiaoViec.js
import mongoose from "mongoose";

const giaoViecSchema = new mongoose.Schema(
  {
    title: { type: String },
    description: { type: String },
    assignedTo: { type: String },
    assignedBy: { type: String },
    dueDate: { type: Date },
    priority: { type: String, default: "medium" },
    status: { type: String, default: "pending" },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "GIAOVIEC" },
);

const GiaoViec = mongoose.model("GIAOVIEC", giaoViecSchema);
export default GiaoViec;
