const express = require("express");
const router = express.Router();
const Razorpay = require("razorpay");
const crypto = require("crypto");
const Booking = require("../models/booking");
const Listing = require("../models/listing");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Create an order (called from client)
router.post("/create-order", async (req, res, next) => {
  try {
    const { listingId, amount, dates } = req.body;
    // amount expected in rupees, convert to paise
    const amountPaise = Math.round(Number(amount) * 100);

    // Optionally validate listing exists
    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(400).json({ error: "Listing not found" });

    const options = {
      amount: amountPaise,
      currency: "INR",
      receipt: `rcpt_${Date.now()}`,
      payment_capture: 1 // auto-capture
    };

    const order = await razorpay.orders.create(options);
    return res.json({ order });
  } catch (err) {
    next(err);
  }
});

// Verify payment signature & save booking
router.post("/verify-payment", async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, listingId, dates } = req.body;

    // verify signature
    const generated_signature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    if (generated_signature !== razorpay_signature) {
      return res.status(400).json({ success: false, message: "Invalid signature" });
    }

    // save booking
    const booking = new Booking({
      listing: listingId,
      user: req.user._id,
      amount: 0, // optionally fill amount if needed
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      dates
    });
    await booking.save();

    return res.json({ success: true, booking });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
