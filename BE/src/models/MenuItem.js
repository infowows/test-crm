// src/models/MenuItem.js
import mongoose from "mongoose";

const menuItemSchema = new mongoose.Schema(
  {
    label: { type: String },
    icon: { type: String },
    iconUrl: { type: String },
    order: { type: Number },
    visible: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "MENU_ICONS" },
);

const MenuItem = mongoose.model("MENU_ICONS", menuItemSchema);
export default MenuItem;
