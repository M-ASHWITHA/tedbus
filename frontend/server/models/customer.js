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
  // --- added for Task 2 (notifications) ---
  // language used for notifications (and, later, for the whole app)
  language: {
    type: String,
    default: "en",
  },
  // Task 5: the colour theme the user chose ('light' or 'dark'); empty = never chosen
  theme: {
    type: String,
    enum: ['light', 'dark'],
  },
  notificationPreferences: {
    email: { type: Boolean, default: true },
    push: { type: Boolean, default: true },
    promotional: { type: Boolean, default: true },
  },
  // browsers/devices that allowed push notifications
  pushSubscriptions: [
    {
      endpoint: { type: String, required: true },
      keys: {
        p256dh: { type: String, required: true },
        auth: { type: String, required: true },
      },
    },
  ],
});

module.exports=mongoose.model("Customers",customerSchema)