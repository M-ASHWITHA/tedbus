const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

const commentSchema = new mongoose.Schema({
  author: { type: ObjectId, ref: 'Customers', required: true },
  text: { type: String, required: true, trim: true, maxlength: 1000 },
}, { timestamps: true });

const postSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 150 },
  body: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
  imageUrl: { type: String },
  category: {
    type: String,
    enum: ['routes', 'destinations', 'travel-advice', 'general'],
    default: 'general',
  },
  author: { type: ObjectId, ref: 'Customers', required: true },

  likedBy: [{ type: ObjectId, ref: 'Customers' }],
  likeCount: { type: Number, default: 0 },
  comments: [commentSchema],
  commentCount: { type: Number, default: 0 },
  // "engagement score" used for the Popular section
  score: { type: Number, default: 0 },

  // moderation
  reports: [{ user: { type: ObjectId, ref: 'Customers' }, reason: String }],
  hidden: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Post', postSchema);
