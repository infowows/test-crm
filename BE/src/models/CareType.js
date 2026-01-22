import mongoose from "mongoose";

const loaiChamSocSchema = new mongoose.Schema(
  {},
  { collection: "LOAI_CHAM_SOC", strict: false },
);

const CareType = mongoose.model("CareType", loaiChamSocSchema);

export default CareType;
