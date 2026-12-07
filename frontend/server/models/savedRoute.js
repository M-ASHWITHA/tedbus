const mongoose = require('mongoose');
const { ObjectId } = mongoose.Schema.Types;

// A route a user saved for quick access (start, optional stops, destination).
const savedRouteSchema = new mongoose.Schema({
  user: { type: ObjectId, ref: 'Customers', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  points: [{
    _id: false,
    name: { type: String, required: true, maxlength: 200 },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  }],
}, { timestamps: true });

module.exports = mongoose.model('SavedRoute', savedRouteSchema);
