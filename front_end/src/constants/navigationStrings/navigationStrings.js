export default {
    // Navigation
    LOGIN: "/login",
    SIGNUP: "/signup",
    FORGOT_PASSWORD: "/forgot-password",
    VERIFY_OTP: "/verify-otp",
    RESET_PASSWORD: "/reset-password", 
    PRODUCTS: "/products",
    HOME: "/",
    PRODUCT_DETAIL: "/products/:id",
    // Old URL of the product page. Bookmarks and shared links still use it, so the router
    // redirects it to PRODUCT_DETAIL (see LegacyProductRedirect in AppRouter.jsx).
    LEGACY_PRODUCT_DETAIL: "/product/:id",
    CART: "/cart",
    ORDERS: "/orders",
    PROFILE: "/profile",
    SETTINGS: "/settings",
    TERMS: "/terms",
    PRIVACY_POLICY: "/privacy-policy",
    ADMIN: "/admin",
    SELLER_APPLICATIONS: "/admin/seller-applications",
    SELLER: "/seller",
    SELLER_ORDERS: "/seller/orders",
    SELLER_ANALYTICS: "/seller/analytics",
    WISHLIST: "/wishlist",
    SELLER_KYC_DOCUMENTS: "/seller/documents",
    SELLER_VOUCHERS: "/seller/vouchers",
    ADMIN_COUPONS: "/admin/coupons",
};