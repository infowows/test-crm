// src/models/Customer.js
import mongoose from "mongoose";

const customerSchema = new mongoose.Schema(
  {
    name: { type: String },
    type: { type: String },
    field: { type: String },
    address: { type: String },
    phone: { type: String },
    email: { type: String },
    contactPerson: { type: String },
    source: { type: String },
    tags: [{ type: String }],
    status: { type: String, default: "active" },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "DSKH" },
);

const Customer = mongoose.model("DSKH", customerSchema);
export default Customer;
