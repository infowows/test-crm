import mongoose from "mongoose";

const chiPhiKhacPLHDSchema = new mongoose.Schema(
  {},
  { collection: "CHIPHIKHAC_PLHD", strict: false },
);

const ContractOtherCost = mongoose.model(
  "ContractOtherCost",
  chiPhiKhacPLHDSchema,
);

export default ContractOtherCost;
