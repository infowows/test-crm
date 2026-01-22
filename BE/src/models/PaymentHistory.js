// src/models/PaymentHistory.js
import mongoose from "mongoose";

const paymentHistorySchema = new mongoose.Schema(
  {
    referenceNo: { type: String },
    referenceType: { type: String }, // 'invoice', 'contract', etc
    amount: { type: Number },
    paymentDate: { type: Date },
    paymentMethod: { type: String },
    accountUsed: { type: String },
    notes: { type: String },
    approvedBy: { type: String },
    status: { type: String, default: "completed" },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "LICHSU_THANHTOAN" },
);

const PaymentHistory = mongoose.model("LICHSU_THANHTOAN", paymentHistorySchema);
export default PaymentHistory;
