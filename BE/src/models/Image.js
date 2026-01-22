// src/models/Image.js
import mongoose from "mongoose";

const imageSchema = new mongoose.Schema(
  {
    fileName: { type: String },
    fileUrl: { type: String },
    fileSize: { type: Number },
    mimeType: { type: String },
    referenceTable: { type: String },
    referenceId: { type: String },
    description: { type: String },
    uploadedBy: { type: String },
    uploadedAt: { type: Date, default: Date.now },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: "IMAGE" },
);

const Image = mongoose.model("IMAGE", imageSchema);
export default Image;
