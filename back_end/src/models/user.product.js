import mongoose from "mongoose";

export const PRODUCT_CATEGORIES = [
  "electronics",
  "fashion",
  "home",
  "beauty",
  "accessories",
  "audio",
  "laptops",
  "premium",
  "uncategorized",
];

const productSchema = new mongoose.Schema({
  title: String,
  description: String,
  price: Number,
  stock: Number,
  image: String,
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: false,
  },
  category: {
    type: [String],
    enum: PRODUCT_CATEGORIES,
    default: ["uncategorized"],
  },
},{
    timestamps:true
});

// ── Indexes that back pagination ──
// skip/limit pagination always sorts. Without an index MongoDB must load EVERY
// matching product into memory and sort it, then throw most away. With an index
// whose order matches the sort, it just walks the index and stops after `limit`.
// (Mongoose builds these automatically on startup.)
productSchema.index({ createdAt: -1, _id: -1 })            // newest first, all products
productSchema.index({ category: 1, createdAt: -1 })        // category page, newest first
productSchema.index({ price: 1, _id: 1 })                  // price low->high (high->low reuses it backwards)
productSchema.index({ seller: 1, createdAt: -1 })          // seller dashboard

const Product= mongoose.model("Product", productSchema);
export default Product;
