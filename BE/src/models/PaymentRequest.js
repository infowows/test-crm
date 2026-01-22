import mongoose from "mongoose";

const denghiThanhToanSchema = new mongoose.Schema(
  {},
  { collection: "DENGHI_THANHTOAN", strict: false },
);

const PaymentRequest = mongoose.model("PaymentRequest", denghiThanhToanSchema);

export default PaymentRequest;
