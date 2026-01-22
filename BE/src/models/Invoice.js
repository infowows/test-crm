// src/models/Invoice.js
import mongoose from "mongoose";

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNo: { type: String, unique: true },
    customer: { type: String },
    date: { type: Date },
    dueDate: { type: Date },
    items: [
      {
        description: { type: String },
        quantity: { type: Number },
        unit: { type: String },
        unitPrice: { type: Number },
        total: { type: Number },
      },
    ],
    subtotal: { type: Number },
    tax: { type: Number },
    total: { type: Number },
    status: { type: String, default: "draft" },
    createdBy: { type: String },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "HOADON_VAT" },
);

const Invoice = mongoose.model("HOADON_VAT", invoiceSchema);
export default Invoice;
