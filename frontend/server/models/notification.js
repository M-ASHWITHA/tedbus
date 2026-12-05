const mongoose = require('mongoose');
const { ObjectId, Mixed } = mongoose.Schema.Types;

// One row per delivery channel of a notification.
// status: pending  -> waiting for the first attempt
//         sent     -> delivered
//         retrying -> failed, but another attempt is scheduled (nextRetryAt)
//         failed   -> failed and we gave up after the maximum number of attempts
//         skipped  -> not tried (user turned it off, or the channel is not set up)
const channelSchema = new mongoose.Schema({
  channel: { type: String, enum: ['inapp', 'email', 'push'], required: true },
  status: { type: String, enum: ['pending', 'sent', 'retrying', 'failed', 'skipped'], default: 'pending' },
  attempts: { type: Number, default: 0 },
  lastError: { type: String },
  sentAt: { type: Date },
  nextRetryAt: { type: Date },
}, { _id: false });

const notificationSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: 'Customers', required: true, index: true },
  type: {
    type: String,
    enum: ['booking_confirmation', 'cancellation', 'schedule_change', 'journey_reminder', 'promotional'],
    required: true,
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  language: { type: String, default: 'en' },
  data: { type: Mixed },
  channels: [channelSchema],
  read: { type: Boolean, default: false },
}, { timestamps: true });

notificationSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
