import mongoose, { trusted } from "mongoose";
const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    // Stored and searched in lower case with no surrounding spaces, so "A@x.com" and "a@x.com"
    // cannot become two different accounts.
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: function () {
      return this.provider === 'local';
    }
  },
  provider: {
    type: String,
    enum: ['local', 'google', 'facebook'],
    default: 'local'
  },
  role: {
    type: String,
    enum: ['user', 'seller', 'admin'],
    default: 'user'
  },
  sellerStatus: {
    type: String,
    enum: ['not_applicable', 'pending', 'approved', 'rejected'],
    default: 'not_applicable'
  },
  sellerDocuments: {
  aadharNumber: { type: String, required: false },
  aadharImage: { type: String, required: false },
  panNumber: { type: String, required: false },
  panImage: { type: String, required: false },
  gstin: { type: String, required: false },
  submittedAt: { type: Date, required: false },
},
  profileImage: {
    type: String,
    required: false
  },
  // ── Email ownership ──
  // false     = signed up with this address but has not proved it is theirs: cannot log in yet.
  // true      = proved (the emailed code, a password reset, or a verified Google/Facebook sign-in).
  // undefined = account created before email verification existed: trusted, exactly as before.
  emailVerified: {
    type: Boolean
  },
  // The verification code (stored only as a fingerprint). Hidden from normal queries so it can never
  // leak into an API response; code that needs it asks with .select("+emailVerifyOtp ...").
  emailVerifyOtp: { type: String, select: false },
  emailVerifyExpiry: { type: Date, select: false },
  emailVerifyAttempts: { type: Number, default: 0, select: false },
  emailVerifySentAt: { type: Date, select: false },
  otp: {
    type: String,
    required: false
  },
  otpExpiry: {
    type: Date,
    required: false
  },
  otpSentAt: {
    type: Date,
    required: false,
  },
  otpAttempts: {
    type: Number,
    default: 0,
  },
  resetToken: {
    type: String,
    required: false,
  },

  resetTokenExpiry: {
    type: Date,
    required: false,
  },
  phone: {
    type: String,
    required: false,
  },
  dateOfBirth: {
    type: Date,
    required: false
  },
  gender: {
    type: String,
    required: false
  },
  loginAttempts: {
    type: Number,
    default: 0
  },
  lockUntil: {
    type: Date,
    required: false
  },
}, {
  timestamps: true
})
// Backs the admin's paginated seller-applications list (filter by role, newest first)
userSchema.index({ role: 1, createdAt: -1 });

let User = mongoose.model("User", userSchema);
export default User;