import mongoose from "mongoose";

const phiDuyTriSchema = new mongoose.Schema(
  {},
  { collection: "Phí Duy Trì", strict: false },
);

const MaintenanceFee = mongoose.model("MaintenanceFee", phiDuyTriSchema);

export default MaintenanceFee;
