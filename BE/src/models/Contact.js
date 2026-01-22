import mongoose from "mongoose";

const nguoiLienHeSchema = new mongoose.Schema(
  {},
  { collection: "NGUOI_LIENHE", strict: false },
);

const Contact = mongoose.model("Contact", nguoiLienHeSchema);

export default Contact;
