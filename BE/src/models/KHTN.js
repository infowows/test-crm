// src/models/KHTN.js
import mongoose from "mongoose";

const khtnSchema = new mongoose.Schema(
  {
    name: { type: String },
    code: { type: String },
    description: { type: String },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "KHTN" },
);

const KHTN = mongoose.model("KHTN", khtnSchema);
export default KHTN;
