// src/models/Contract.js
import mongoose from "mongoose";

const contractSchema = new mongoose.Schema(
  {
    contractNo: { type: String, unique: true },
    customer: { type: String },
    startDate: { type: Date },
    endDate: { type: Date },
    value: { type: Number },
    paymentTerms: { type: String },
    description: { type: String },
    status: { type: String, default: "active" },
    attachments: [{ type: String }],
    createdBy: { type: String },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "HOPDONG" },
);

const Contract = mongoose.model("HOPDONG", contractSchema);
export default Contract;
