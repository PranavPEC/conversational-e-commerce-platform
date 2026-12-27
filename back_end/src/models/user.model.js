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