import mongoose from "mongoose";

const taikhoanThanhToanSchema = new mongoose.Schema(
  {},
  { collection: "TAIKHOAN_THANHTOAN", strict: false },
);

const PaymentAccount = mongoose.model(
  "PaymentAccount",
  taikhoanThanhToanSchema,
);

export default PaymentAccount;
