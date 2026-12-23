import Product, { PRODUCT_CATEGORIES } from "../models/user.product.js";
import uploadOnCloudinary, { UploadError } from "../config/cloudinary.js";
import { sendSuccess, sendError } from "../utils/apiResponse.js";
import { emitStockUpdate } from "../socket/emitters.js";
import { parsePagination, buildPaginationMeta } from "../utils/pagination.js";

// ── Allowed sort orders for product lists ──
// The client sends a NAME (?sort=price_asc), never a raw Mongo sort object.
// Whitelisting stops anyone from sorting on arbitrary fields (e.g. fields we
// never indexed, which would make the query slow).
// Every order ends with `_id` as a tie-breaker: many products can share the same
// price or createdAt, and without a unique last key MongoDB may return tied rows
// in a different order on each request, so page 2 could repeat or skip items.
const PRODUCT_SORTS = {
    newest:     { createdAt: -1, _id: -1 },
    oldest:     { createdAt: 1,  _id: 1 },
    price_asc:  { price: 1,      _id: 1 },
    price_desc: { price: -1,     _id: -1 },
}
const DEFAULT_SORT = "newest"

// ── Parse and normalize a categories value from FormData ──
// FormData sends arrays as JSON strings (Admin.jsx stringifies before appending).
// Falls back gracefully to a plain string for legacy callers.
const parseCategories = (raw) => {
    if (!raw) return null
    let arr
    try {
        arr = JSON.parse(raw)               // expect JSON array string from frontend
    } catch {
        arr = [raw]                         // legacy fallback: treat as single value
    }
    if (!Array.isArray(arr)) arr = [arr]
    return arr.map(c => String(c).trim().toLowerCase()).filter(Boolean)
}

// Create Product  (Seller Only)
export const createProduct = async (req, res) => {
    try {
        const { title, description, price, stock, category } = req.body;

        if (!title || !description || !price || !stock || !category) {
            return sendError(res, 400, "Please provide all required fields: title, description, price, stock, category.");
        }

        const categories = parseCategories(category)
        if (!categories || categories.length === 0) {
            return sendError(res, 400, "At least one category is required.")
        }
        const invalidCategory = categories.find(c => !PRODUCT_CATEGORIES.includes(c))
        if (invalidCategory) {
            return sendError(res, 400, `Invalid category: ${invalidCategory}`)
        }

        if (price < 0 || stock < 0) {
            return sendError(res, 400, "Price and stock cannot be negative.");
        }

        // Upload the image to Cloudinary if one was sent. If the upload fails this throws
        // UploadError, so no product is created without the image the seller chose.
        let image;
        if (req.file) {
            image = await uploadOnCloudinary(req.file);
        }

        const newProduct = await Product.create({
            title,
            description,
            price: Number(price),   // req.body values from FormData come as strings — convert
            stock: Number(stock),
            category: categories,
            image,
            seller: req.userId,     // req.userId was attached by checkAuth middleware
        });

        return sendSuccess(res, 201, "Product Created Successfully.", { product: newProduct });

    } catch (error) {
        if (error instanceof UploadError) {
            return sendError(res, 502, error.message);
        }
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
};


// Get All Products  (Public, paginated)
// Query params (all optional):
//   category  -> filter, e.g. ?category=audio
//   search    -> text search on title / description / category
//   page      -> 1-based page number            (default 1)
//   limit     -> items per page, max 50         (default 12)
//   sort      -> newest | oldest | price_asc | price_desc   (default newest)
export const getAllProducts = async (req, res) => {
    try {
        // typeof checks: ?category=a&category=b arrives as an ARRAY, and calling
        // .toLowerCase() on an array would throw and return a 500.
        const category = typeof req.query.category === "string" ? req.query.category.toLowerCase() : undefined
        const search = typeof req.query.search === "string" ? req.query.search.trim() : undefined

        const queryConditions = []
        if (category) {
            // category is now an array field — $in matches any product whose
            // category array CONTAINS the requested category string
            queryConditions.push({ category: { $in: [category] } })
        }

        if (search) {
            const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
            const searchRegex = new RegExp(escapedSearch, "i")

            queryConditions.push({
                $or: [
                    { title: searchRegex },
                    { description: searchRegex },
                    { category: searchRegex },   // regex on array field checks any element
                ],
            })
        }

        let query = {}
        if (queryConditions.length === 1) {
            query = queryConditions[0]
        } else if (queryConditions.length > 1) {
            query = { $and: queryConditions }
        }

        const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12, maxLimit: 50 })

        // Object.hasOwn (not `PRODUCT_SORTS[x]`) so ?sort=constructor or ?sort=toString
        // can't match properties inherited from Object.prototype.
        const sortKey = Object.hasOwn(PRODUCT_SORTS, req.query.sort) ? req.query.sort : DEFAULT_SORT

        // Two independent questions, asked to MongoDB at the same time:
        //   1) the rows for THIS page   2) how many rows match in TOTAL
        // Promise.all runs them in parallel, so we pay for the slower one, not both.
        // .lean() returns plain JS objects instead of full Mongoose documents —
        // faster and lighter, and fine because we only read and send JSON.
        const [products, totalItems] = await Promise.all([
            Product.find(query).sort(PRODUCT_SORTS[sortKey]).skip(skip).limit(limit).lean(),
            Product.countDocuments(query),
        ])

        return sendSuccess(res, 200, "Products Fetched Successfully.", {
            products,
            pagination: buildPaginationMeta({ page, limit, totalItems }),
        });
    } catch (error) {
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
};


// Get Single Product By ID  (Public)
export const getProductById = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id).populate("seller", "name");
        if (!product) {
            return sendError(res, 404, "Product Not Found.");
        }
        return sendSuccess(res, 200, "Product Fetched Successfully.", { product });
    } catch (error) {
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
};


// Get My Products  (Seller Only, paginated) — only returns products owned by req.userId
// Query params: page (default 1), limit (default 10, max 50). Newest first.
export const getMyProducts = async (req, res) => {
    try {
        const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10, maxLimit: 50 })
        const filter = { seller: req.userId }   // .find() and .countDocuments() both cast the string id for us

        const [products, totalItems] = await Promise.all([
            Product.find(filter).sort(PRODUCT_SORTS.newest).skip(skip).limit(limit).lean(),
            Product.countDocuments(filter),
        ])

        return sendSuccess(res, 200, "My Products Fetched Successfully.", {
            products,
            pagination: buildPaginationMeta({ page, limit, totalItems }),
        });
    } catch (error) {
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
};


// Update Product  (Admin Only)
export const updateProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return sendError(res, 404, "Product Not Found.");
        }
        // Ownership check: only the owning seller can update; admins bypass this
        // Legacy products (seller === null) are admin-only — no seller can claim them
        if (req.userRole !== 'admin') {
            if (!product.seller || product.seller.toString() !== req.userId) {
                return sendError(res, 403, "Access denied. You can only update your own products.");
            }
        }

        const { title, description, price, stock, category } = req.body;

        // const product = await Product.findById(req.params.id);
        // if (!product) {
        //     return sendError(res, 404, "Product Not Found.");
        // }

        if (price !== undefined && Number(price) < 0) {
            return sendError(res, 400, "Price cannot be negative.");
        }
        if (stock !== undefined && Number(stock) < 0) {
            return sendError(res, 400, "Stock cannot be negative.");
        }

        if (category !== undefined) {
            const categories = parseCategories(category)
            if (!categories || categories.length === 0) {
                return sendError(res, 400, "At least one category is required.")
            }
            const invalidCategory = categories.find(c => !PRODUCT_CATEGORIES.includes(c))
            if (invalidCategory) {
                return sendError(res, 400, `Invalid category: ${invalidCategory}`)
            }
            product.category = categories
        }

        // Only update fields that were actually sent
        if (title)       product.title       = title;
        if (description) product.description = description;
        if (price !== undefined) product.price = Number(price);   // FormData sends strings
        if (stock !== undefined) product.stock = Number(stock);

        // If a new image was uploaded, replace the old one
        if (req.file) {
            product.image = await uploadOnCloudinary(req.file);
        }

        await product.save();

        // Broadcast the new stock level if the seller/admin changed it
        if (stock !== undefined) emitStockUpdate(product);

        return sendSuccess(res, 200, "Product Updated Successfully.", { product });

    } catch (error) {
        if (error instanceof UploadError) {
            return sendError(res, 502, error.message);
        }
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
};


// Delete Product  (Seller Only)
export const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) {
            return sendError(res, 404, "Product Not Found.");
        }

        // Ownership check: only the owning seller can delete; admins bypass this
        if (req.userRole !== 'admin') {
            if (!product.seller || product.seller.toString() !== req.userId) {
                return sendError(res, 403, "Access denied. You can only delete your own products.");
            }
        }

        await Product.findByIdAndDelete(req.params.id);

        return sendSuccess(res, 200, "Product Deleted Successfully.");

    } catch (error) {
        console.error(error);
        return sendError(res, 500, "Internal Server Error", error.message);
    }
};