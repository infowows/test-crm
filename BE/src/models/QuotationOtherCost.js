import mongoose from "mongoose";

const chiPhiKhacBGSchema = new mongoose.Schema(
  {},
  { collection: "CHIPHIKHAC_BG", strict: false },
);

const QuotationOtherCost = mongoose.model(
  "QuotationOtherCost",
  chiPhiKhacBGSchema,
);

export default QuotationOtherCost;
