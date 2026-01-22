import mongoose from "mongoose";

const dkttPLHDSchema = new mongoose.Schema(
  {},
  { collection: "DKTT_PLHD", strict: false },
);

const ContractPaymentTerms = mongoose.model(
  "ContractPaymentTerms",
  dkttPLHDSchema,
);

export default ContractPaymentTerms;
