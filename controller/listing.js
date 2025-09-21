const listings = require("../models/listing");
// const { Client } = require('@googlemaps/google-maps-services-js');
require('dotenv').config(); // only if you haven’t loaded .env in app.js

// const client = new Client();


module.exports.index = async (req, res) => {
    const allListing = await listings.find({});
    res.render("../views/listings/index.ejs", { allListing });
}


module.exports.rendernewForm = async (req, res) => {
    res.render("listings/form.ejs");
};


module.exports.showsallListings = async (req, res, next) => {
  const { id } = req.params;
  try {
    const listing = await listings.findById(id)
      .populate({ path: "reviews", populate: { path: "author" } })
      .populate("owner");

    if (!listing) {
      req.flash("error", "Listing you requested does not exist");
      return res.redirect("/listings");
    }

    res.render("listings/show", { listing, currUser: req.user });
  } catch (err) {
    next(err);
  }
};
module.exports.rendereditForm = async (req, res) => {
    let { id } = req.params;
    const listing = await listings.findById(id);
    if (!listing) {
        req.flash("error", " Listing you are requested for does not exist");
       return res.render("/listings");
    }

        let originalImageUrl = listing.image.url.replace("/upload", "/upload/w_250");
    res.render("listings/edit", { listing, originalImageUrl });
}


module.exports.updateListing = async (req, res) => {
    let { id } = req.params;
    let listing = await listings.findByIdAndUpdate(id, { ...req.body.listing });

    if (typeof req.file !== "undefined") {
        let url = req.file.path;
        let filename = req.file.filename;
        listing.image = { url, filename };
        await listing.save();
    }
    req.flash("success", " listing update successfully");
    res.redirect(`/listings/${id}`);
}

module.exports.destroyListing = async (req, res) => {
    let { id } = req.params;
    await listings.findByIdAndDelete(id, { ...req.body.listing });
    req.flash("success", " listing Deleted");
    res.redirect("/listings");
}


module.exports.createListing = async (req, res, next) => {


  
    let url = req.file.path;
    let filename = req.file.filename;

    let newListing = await new listings(req.body.listing);
    newListing.owner = req.user._id;
   newListing.image = { url, filename };

    await newListing.save();
    req.flash("success", "new listing successfully created");
    res.redirect("/listings");
}