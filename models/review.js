const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const ReviewSchema = new Schema({
  comment: {
    type: String,
    required: true, // ✅ matches Joi validation
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    required: true, // ✅ matches Joi validation
  },
  date: {
    type: Date,
    default: Date.now, // ✅ saves current date
  },
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User", // assumes you have a User model
  },
});

module.exports = mongoose.model("Review", ReviewSchema);
