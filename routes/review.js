const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const { reviewSchema } = require("../schema.js");
const { isLoggedIn, isOwner,validateReview,validateListing,isReviewAuthor } = require("../middleware.js");
const { deleteReview } = require("../controller/reviews.js");
const ReviewController = require("../controller/reviews.js");

 

// Create a review
router.post("/", isLoggedIn, validateReview, wrapAsync(ReviewController.createReview));

// Delete a review
router.delete("/:reviewId", isLoggedIn, isReviewAuthor, wrapAsync(ReviewController.deleteReview));

module.exports = router;