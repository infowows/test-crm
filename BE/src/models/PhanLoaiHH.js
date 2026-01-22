// src/models/PhanLoaiHH.js
import mongoose from "mongoose";

const phanLoaiHHSchema = new mongoose.Schema(
  {
    name: { type: String },
    code: { type: String },
    description: { type: String },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "PHANLOAI_HH" },
);

const PhanLoaiHH = mongoose.model("PHANLOAI_HH", phanLoaiHHSchema);
export default PhanLoaiHH;
