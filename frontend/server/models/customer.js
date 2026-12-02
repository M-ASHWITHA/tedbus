const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const customerSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  googleId: {
    type: String,
    required: false,
  },
  age: {
    type: Number,
    required: false,
  },
  gender: {
    type: String,
    required: false,
  },
  email: {
    type: String,
    required: true,
  },
  dateOfBirth: {
    type: String,
    required: false,
  },
  profilePicture: {
    type: String,
    required: false,
  },
  // --- added for Task 1 (community) ---
  // true when Google confirmed this person's email at sign-in
  isVerified: {
    type: Boolean,
    default: false,
  },
  // "user" or "admin" (admins are set with ADMIN_EMAILS in .env)
  role: {
    type: String,
    default: "user",
  },
});

module.exports=mongoose.model("Customers",customerSchema)