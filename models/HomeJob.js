import mongoose from "mongoose";

const CareerOpportunitiesSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  subtitle: {
    type: String,
    required: true,
  },
  skills: {
    type: String,
    required: true,
  },
  iconColor: {
    type: String,
    default: "#ffffff",
  },
  icon: {
    type: String,
    required: true,
  },
  backgroundColor: { type: String },

  isdel: {
    type: Boolean,
    default: false,
  },
});

export const CareerOpportunities = mongoose.model(
  "CareerOpportunities",
  CareerOpportunitiesSchema,
);

const popularRolesSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  subtitle: {
    type: String,
  },
  skills: {
    type: String,
    required: true,
  },
  iconColor: {
    type: String,
    default: "#ffffff",
  },
  icon: {
    type: String,
    required: true,
  },
  backgroundColor: { type: String },

  isdel: {
    type: Boolean,
    default: false,
  },
});

export const popularRoles = mongoose.model("PopularRoles", popularRolesSchema);
