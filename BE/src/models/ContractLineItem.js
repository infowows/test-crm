import mongoose from "mongoose";

const hangmucPLHDSchema = new mongoose.Schema(
  {},
  { collection: "HANGMUC_PLHD", strict: false },
);

const ContractLineItem = mongoose.model("ContractLineItem", hangmucPLHDSchema);

export default ContractLineItem;
