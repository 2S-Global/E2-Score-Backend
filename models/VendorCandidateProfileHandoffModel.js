import mongoose from "mongoose";

const vendorCandidateProfileHandoffSchema = new mongoose.Schema(
  {
    ticketHash: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true },
);

vendorCandidateProfileHandoffSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 },
);

const VendorCandidateProfileHandoff = mongoose.model(
  "VendorCandidateProfileHandoff",
  vendorCandidateProfileHandoffSchema,
);

export default VendorCandidateProfileHandoff;
