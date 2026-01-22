// src/models/PhanLoaiKH.js
import mongoose from "mongoose";

const phanLoaiKHSchema = new mongoose.Schema(
  {
    name: { type: String },
    code: { type: String },
    description: { type: String },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "PHANLOAI_KH" },
);

const PhanLoaiKH = mongoose.model("PHANLOAI_KH", phanLoaiKHSchema);
export default PhanLoaiKH;
