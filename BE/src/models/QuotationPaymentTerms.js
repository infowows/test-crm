import mongoose from "mongoose";

const dkttBGSchema = new mongoose.Schema(
  {},
  { collection: "DKTT_BG", strict: false },
);

const QuotationPaymentTerms = mongoose.model(
  "QuotationPaymentTerms",
  dkttBGSchema,
);

export default QuotationPaymentTerms;
