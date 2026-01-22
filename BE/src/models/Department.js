// src/models/Department.js
import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema(
  {
    departmentName: { type: String, required: true },
    description: { type: String },
    manager: { type: String },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "CD_PHONGBAN" },
);

const Department = mongoose.model("CD_PHONGBAN", departmentSchema);
export default Department;
