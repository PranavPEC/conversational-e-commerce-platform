// utils/pagination.js
//
// Two tiny helpers shared by every paginated endpoint (products now,
// orders / wishlist / admin lists later). Keeping them in one place means
// every list in the app validates `?page=` and `?limit=` the same way and
// returns the same `pagination` object to the frontend.

// ── parsePagination ──
// Turns the raw query string into safe numbers.
//   ?page=3&limit=12  ->  { page: 3, limit: 12, skip: 24 }
//
// Why "safe"? Anything in req.query is user input. It can be missing ("")
// , text ("abc"), negative ("-5"), huge ("999999") or even an object
// (?page[$gt]=1). We never trust it: bad values fall back to defaults and
// `limit` is capped so nobody can ask for the whole database in one request.
export const parsePagination = (query, { defaultLimit = 12, maxLimit = 50 } = {}) => {
    const rawPage = Number.parseInt(query.page, 10)
    const rawLimit = Number.parseInt(query.limit, 10)

    const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1

    let limit = Number.isInteger(rawLimit) && rawLimit > 0 ? rawLimit : defaultLimit
    limit = Math.min(limit, maxLimit)

    // skip = how many documents to jump over before we start reading.
    // Page 1 skips 0, page 2 skips `limit`, page 3 skips `2 * limit`...
    return { page, limit, skip: (page - 1) * limit }
}

// ── buildPaginationMeta ──
// The "table of contents" the frontend needs to draw page buttons or to know
// whether infinite scroll has anything left to load.
export const buildPaginationMeta = ({ page, limit, totalItems }) => {
    const totalPages = Math.ceil(totalItems / limit)   // 0 when there are no items
    return {
        page,
        limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
    }
}
