import mongoose from "mongoose";

const phuLucHopDongSchema = new mongoose.Schema(
  {},
  { collection: "PHULUC_HOPDONG", strict: false },
);

const ContractAttachment = mongoose.model(
  "ContractAttachment",
  phuLucHopDongSchema,
);

export default ContractAttachment;
