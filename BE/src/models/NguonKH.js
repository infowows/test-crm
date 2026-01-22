// src/models/NguonKH.js
import mongoose from "mongoose";

const nguonKHSchema = new mongoose.Schema(
  {
    name: { type: String },
    code: { type: String },
    description: { type: String },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "NGUON_KH" },
);

const NguonKH = mongoose.model("NGUON_KH", nguonKHSchema);
export default NguonKH;
