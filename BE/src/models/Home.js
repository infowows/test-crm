import mongoose from "mongoose";

const homeSchema = new mongoose.Schema(
  {},
  { collection: "HOME", strict: false },
);

const Home = mongoose.model("Home", homeSchema);

export default Home;
