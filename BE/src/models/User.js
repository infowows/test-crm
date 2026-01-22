// src/models/User.js
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    email: { type: String },
    fullname: { type: String },
    chucVu: { type: String },
    phongBan: { type: String },
    avatar: { type: String },
    isActive: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "DSNV" },
);

const User = mongoose.model("DSNV", userSchema);
export default User;
