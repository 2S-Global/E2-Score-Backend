import mongoose from "mongoose";
const initialStats = [
  { label: "Corporates", base: 2400000, initialStats: 2400000, growthRate: 80 },
  { label: "Institutes", base: 130000, initialStats: 130000, growthRate: 80 },
  {
    label: "Employees",
    base: 26000000,
    initialStats: 26000000,
    growthRate: 80,
  },
  {
    label: "Verifications",
    base: 40000,
    initialStats: 40000,
    growthRate: 80,
  },
];
const statsSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: true,
      unique: true,
    },

    base: {
      type: Number,
      required: true,
    },
    initialStats: {
      type: Number,
      required: true,
    },

    growthRate: {
      type: Number,
      default: 80,
    },

    lastGrowthDay: {
      type: String,
      default: null,
    },
  },
  { timestamps: true },
);

const HomeStats = mongoose.model("HomeStats", statsSchema);
export default HomeStats;
