import mongoose from "mongoose";

const ghinhanSchema = new mongoose.Schema(
  {},
  { collection: "GHINHAN", strict: false },
);

const Reminder = mongoose.model("Reminder", ghinhanSchema);

export default Reminder;
