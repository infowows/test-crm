import mongoose from "mongoose";

const dmhhSchema = new mongoose.Schema(
  {},
  { collection: "DMHH", strict: false },
);

const Product = mongoose.model("Product", dmhhSchema);

export default Product;
