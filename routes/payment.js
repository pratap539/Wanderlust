const express = require("express");
const router = express.Router();
const Razorpay = require("razorpay");
const crypto = require("crypto");
const Booking = require("../models/booking");
const Listing = require("../models/listing");

// ---------------- SAFE RAZORPAY INIT ----------------
let razorpay;

if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
  console.log("✅ Razorpay initialized");
} else {
  console.log("⚠ Razorpay keys missing. Payments disabled.");
}

// ---------------- CREATE ORDER ----------------
router.post("/create-order", async (req, res, next) => {
  try {
    if (!razorpay) {
      return res.status(503).json({ error: "Payment service unavailable" });
    }

    const { listingId, amount, dates } = req.body;
    const amountPaise = Math.round(Number(amount) * 100);

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(400).json({ error: "Listing not found" });
    }

    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: `rcpt_${Date.now()}`,
      payment_capture: 1,
    });

    res.json({ order });
  } catch (err) {
    next(err);
  }
});

// ---------------- VERIFY PAYMENT ----------------
router.post("/verify-payment", async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      listingId,
      dates,
    } = req.body;

    const generatedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (generatedSignature !== razorpay_signature) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid signature" });
    }

    const booking = new Booking({
      listing: listingId,
      user: req.user._id,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      dates,
    });

    await booking.save();

    res.json({ success: true, booking });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
