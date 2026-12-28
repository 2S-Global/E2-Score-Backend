import Transaction from "../../models/transactionModel.js";
import User from "../../models/userModel.js";
import UserVerification from "../../models/userVerificationModel.js";
import mongoose from "mongoose";
import CompanyPackage from "../../models/companyPackageModel.js";
import JobApplication from "../../models/jobApplicationModel.js";
import Job from "../../models/company_Models/JobPostingModel.js";
import {
  GetProgressBulk,
  getFillupProfileMinimal,
} from "../../utility/helper/getFillupProfile.js";
/**
 * @route POST /api/dashboard/getTotal
 * @summary getting the totals of all blocks in admin dashboard
 * @description This endpoint gives the total number of data for admin authenticated user.
 * @security BearerAuth
 * @returns {object} 200 - Data Fetched successfully!
 * @returns {object} 500 - Error fetching Data
 */

export const getTotal = async (req, res) => {
  try {
    const [totalCompany, totalInstitution, totalCandidate] = await Promise.all([
      User.countDocuments({ role: 2, is_del: false }), // Users with role_id = 1
      User.countDocuments({ role: 3, is_del: false }), // Fully verified users
      User.countDocuments({ role: 1, is_del: false }), // Pending verification users
    ]);

    const TotalPayment = "0.00";

    res.status(200).json({
      success: true,
      totalCompany,
      totalInstitution,
      totalCandidate,
      TotalPayment,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/**
 * @route POST /api/dashboard/getMonthlyCompanyDetails
 * @summary getting the totals of all registered companies along with month
 * @description This endpoint gives totals of all registered companies along with month for admin authenticated user. It used in graph
 * @security BearerAuth
 * @returns {object} 200 - Data Fetched successfully!
 * @returns {object} 500 - Error fetching Data
 */
export const getMonthlyCompanyDetails = async (req, res) => {
  try {
    const now = new Date();
    const startDate = new Date();
    startDate.setMonth(now.getMonth() - 11); // Last 12 months including current

    // Step 1: Aggregate monthly user data
    const monthlyData = await User.aggregate([
      {
        $match: {
          role: 2,
          is_del: false,
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          total: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          year: "$_id.year",
          month: "$_id.month",
          total: 1,
        },
      },
    ]);

    // Step 2: Convert data to a Map for faster lookup
    const dataMap = new Map();
    monthlyData.forEach((item) => {
      dataMap.set(`${item.year}-${item.month}`, item.total);
    });

    // Step 3: Generate result for last 12 months
    const monthNames = [
      "",
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    let totalSum = 0;
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);

      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const total = dataMap.get(`${year}-${month}`) || 0;
      totalSum += total;
    }

    const result = [];

    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1); // Safe and immutable

      const year = date.getFullYear();
      const month = date.getMonth() + 1; // 1-based month

      const total = dataMap.get(`${year}-${month}`) || 0;
      const percentage = totalSum ? (total / totalSum) * 100 : 0;

      result.push({
        year,
        month,
        monthName: monthNames[month],
        total,
        percentage: +percentage.toFixed(2),
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Error in getMonthlyCompanyDetails:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/**
 * @route POST /api/dashboard/getMonthlyRegistered
 * @summary getting the totals of all registered users along with month
 * @description This endpoint gives totals of all registered users along with month for admin authenticated user. It used in graph
 * @security BearerAuth
 * @returns {object} 200 - Data Fetched successfully!
 * @returns {object} 500 - Error fetching Data
 */
export const getMonthlyRegistered = async (req, res) => {
  try {
    const now = new Date();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(now.getMonth() - 5); // Last 6 months incl. current

    const monthlyData = await UserVerification.aggregate([
      {
        $match: {
          all_verified: 1,
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          total: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          year: "$_id.year",
          month: "$_id.month",
          total: 1,
        },
      },
    ]);

    // Generate last 6 months with default 0
    const result = [];
    const monthNames = [
      "",
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(now.getMonth() - i);

      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const match = monthlyData.find(
        (item) => item.year === year && item.month === month,
      );

      result.push({
        year,
        month,
        monthName: monthNames[month],
        total: match ? match.total : 0,
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/**
 * @route POST /api/dashboard/getMonthlyCandidateDetails
 * @summary getting the totals of all candidates users along with month
 * @description This endpoint gives totals of all registered candidates along with month for admin authenticated user. It used in graph
 * @security BearerAuth
 * @returns {object} 200 - Data Fetched successfully!
 * @returns {object} 500 - Error fetching Data
 */

export const getMonthlyCandidateDetails = async (req, res) => {
  try {
    const now = new Date();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(now.getMonth() - 5); // Last 6 months including current

    const monthlyData = await User.aggregate([
      {
        $match: {
          role: 1,
          is_del: false,
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          total: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          year: "$_id.year",
          month: "$_id.month",
          total: 1,
        },
      },
    ]);

    // Step 2: Convert results to map for quick access
    const dataMap = new Map();
    monthlyData.forEach((item) => {
      dataMap.set(`${item.year}-${item.month}`, item.total);
    });

    const monthNames = [
      "",
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    const result = [];

    // Step 3: Final result for last 6 months
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const total = dataMap.get(`${year}-${month}`) || 0;

      result.push({
        year,
        month,
        monthName: monthNames[month],
        total,
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Error in getMonthlyCandidateDetails:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/**
 * @route POST /api/dashboard/getMonthlyInstitutionsDetails
 * @summary getting the totals of all institution users along with month
 * @description This endpoint gives totals of all registered institution along with month for admin authenticated user. It used in graph
 * @security BearerAuth
 * @returns {object} 200 - Data Fetched successfully!
 * @returns {object} 500 - Error fetching Data
 */

export const getMonthlyInstitutionsDetails = async (req, res) => {
  try {
    const now = new Date();
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(now.getMonth() - 11); // Last 12 months including current

    const monthlyData = await User.aggregate([
      {
        $match: {
          role: 3,
          is_del: false,
          createdAt: { $gte: twelveMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          total: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          year: "$_id.year",
          month: "$_id.month",
          total: 1,
        },
      },
    ]);

    // Step 2: Convert to a Map for quick access
    const dataMap = new Map();
    monthlyData.forEach((item) => {
      dataMap.set(`${item.year}-${item.month}`, item.total);
    });

    const monthNames = [
      "",
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    const result = [];

    // Step 3: Calculate total sum
    let totalSum = 0;
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;
      const total = dataMap.get(`${year}-${month}`) || 0;
      totalSum += total;
    }

    // Step 4: Final result array with percentages
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const total = dataMap.get(`${year}-${month}`) || 0;
      const percentage = totalSum ? (total / totalSum) * 100 : 0;

      result.push({
        year,
        month,
        monthName: monthNames[month],
        total,
        percentage: +percentage.toFixed(2),
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Error in getMonthlyInstitutionsDetails:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getTotalFrontend = async (req, res) => {
  try {
    // const user_id = req.userId;
    const user_id = new mongoose.Types.ObjectId(req.userId);
    // Get the company package for this employer
    const companyPackage = await CompanyPackage.findOne({
      companyId: user_id,
      is_del: false,
    });

    const totalSelectedPlans = companyPackage?.selected_plan?.length || 0;

    const [
      totalActiveVerification,
      totalPendingVerifications,
      totalTransactionAmountAgg,
    ] = await Promise.all([
      // Fully verified users under this employer
      UserVerification.countDocuments({
        all_verified: 1,
        employer_id: user_id,
      }),

      // Pending verifications under this employer
      UserVerification.countDocuments({
        all_verified: { $in: [0, null] },
        employer_id: user_id,
      }),

      // Total transaction amount under this employer
      Transaction.aggregate([
        {
          $match: {
            employer_id: user_id,
          },
        },
        {
          $group: {
            _id: 0,
            total: { $sum: "$amount" }, // assuming amount is already stored as number
          },
        },
        {
          $project: {
            _id: 0,
            total: 1,
          },
        },
      ]),
    ]);

    // const totalTransactionAmount = totalTransactionAmountAgg[0]?.total || 0;
    const totalTransactionAmount = parseFloat(
      (totalTransactionAmountAgg[0]?.total || 0).toFixed(2),
    );

    res.status(200).json({
      success: true,
      totalSelectedPlans,
      totalActiveVerification,
      totalPendingVerifications,
      totalTransactionAmount,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

/**
 * @route POST /api/dashboard/getMonthlyUserDetails
 * @summary getting the totals of all  users along with month
 * @description This endpoint gives totals of all users along with month for admin authenticated user. It used in graph
 * @security BearerAuth
 * @returns {object} 200 - Data Fetched successfully!
 * @returns {object} 500 - Error fetching Data
 */

export const getMonthlyUserDetails = async (req, res) => {
  try {
    const now = new Date();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(now.getMonth() - 5); // Last 6 months incl. current

    const monthlyData = await User.aggregate([
      {
        $match: {
          // role: 1,
          is_del: false,
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          total: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          year: "$_id.year",
          month: "$_id.month",
          total: 1,
        },
      },
    ]);

    // Generate last 6 months with default 0
    const result = [];
    const monthNames = [
      "",
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(now.getMonth() - i);

      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const match = monthlyData.find(
        (item) => item.year === year && item.month === month,
      );

      result.push({
        year,
        month,
        monthName: monthNames[month],
        total: match ? match.total : 0,
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getMonthlyUserVerificationsFrontend = async (req, res) => {
  try {
    const user_id = new mongoose.Types.ObjectId(req.userId);

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    let startYear, endYear;

    if (currentMonth < 4) {
      startYear = currentYear - 1;
      endYear = currentYear;
    } else {
      startYear = currentYear;
      endYear = currentYear + 1;
    }

    const startDate = new Date(`${startYear}-04-01T00:00:00.000Z`);
    const endDate = new Date(`${endYear}-03-31T23:59:59.999Z`);

    const monthlyData = await UserVerification.aggregate([
      {
        $match: {
          employer_id: user_id,
          all_verified: 1,
          createdAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          total: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          year: "$_id.year",
          month: "$_id.month",
          total: 1,
        },
      },
    ]);

    const result = [];
    const monthNames = [
      "",
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    for (let i = 0; i < 12; i++) {
      const date = new Date(startYear, 3 + i); // Start from April
      const year = date.getFullYear();
      const month = date.getMonth() + 1;

      const match = monthlyData.find(
        (item) => item.year === year && item.month === month,
      );

      result.push({
        year,
        month,
        monthName: `${monthNames[month]} ${year}`,
        monthLabel: `${monthNames[month]} ${year}`, // Correct label
        total: match ? match.total : 0,
      });
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getLatestApplicants = async (req, res) => {
  try {
    const userId = req.userId;

    // 1️⃣ Get jobs posted by logged-in user
    const myJobs = await Job.find(
      { userId: userId, is_del: false },
      { _id: 1 },
    );

    if (!myJobs.length) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
      });
    }

    const jobIds = myJobs.map((job) => job._id);

    // 2️⃣ Get applicants for those jobs
    const appliedCandidates = await JobApplication.aggregate([
      {
        $match: {
          jobId: { $in: jobIds },
          status: "applied", // ✅ only applied candidates
          isDel: false,
        },
      },
      // ✅ ADD THIS
      {
        $sort: { appliedAt: -1 },
      },

      // 🔹 User
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },

      // 🔹 Personal Details
      {
        $lookup: {
          from: "personaldetails",
          localField: "userId",
          foreignField: "userId",
          as: "personalDetails",
        },
      },
      {
        $unwind: { path: "$personalDetails", preserveNullAndEmptyArrays: true },
      },

      // 🔹 Candidate Details
      {
        $lookup: {
          from: "candidatedetails",
          localField: "userId",
          foreignField: "userId",
          as: "candidateDetails",
        },
      },
      {
        $unwind: {
          path: "$candidateDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      // 🔹 Career
      {
        $lookup: {
          from: "usercareers",
          localField: "userId",
          foreignField: "userId",
          as: "career",
        },
      },
      { $unwind: { path: "$career", preserveNullAndEmptyArrays: true } },

      // 🔹 Convert JobRole string → ObjectId
      {
        $addFields: {
          jobRoleObjectId: {
            $cond: {
              if: {
                $and: [
                  { $ne: ["$career.JobRole", null] },
                  { $ne: ["$career.JobRole", ""] },
                ],
              },
              then: { $toObjectId: "$career.JobRole" },
              else: null,
            },
          },
        },
      },

      // 🔹 Job Role Master
      {
        $lookup: {
          from: "list_job_roles",
          localField: "jobRoleObjectId",
          foreignField: "_id",
          as: "jobRoleData",
        },
      },
      { $unwind: { path: "$jobRoleData", preserveNullAndEmptyArrays: true } },

      // ✅ SAME RESPONSE AS BEFORE
      {
        $project: {
          _id: 1,
          jobId: 1,
          userId: 1,
          status: 1,
          noticePeriod: 1,
          experienceLevel: 1,
          preferredTime: 1,
          availabilityOnSaturday: 1,
          willingToRelocate: 1,

          candidateName: "$user.name",
          profilePicture: "$user.profilePicture",

          skills: "$personalDetails.skills",
          currentLocation: "$candidateDetails.currentLocation",

          jobRole: "$jobRoleData.job_role",
          expectedSalary: "$career.expectedSalary",
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      count: appliedCandidates.length,
      data: appliedCandidates,
    });
  } catch (error) {
    console.error("Error fetching applied candidates:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Get All Job Applicants List API
/* export const getAllJobApplicantsList = async (req, res) => {
  try {
    const userId = req.userId;
    const pageValue = Number.parseInt(req.query.page, 10);
    const limitValue = Number.parseInt(req.query.limit, 10);
    const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
    const limit =
      Number.isInteger(limitValue) && limitValue > 0
        ? Math.min(limitValue, 100)
        : 100;
    const sortFields = {
      candidateName: "candidateName",
      jobTitle: "jobTitle",
      noticePeriod: "noticePeriod",
      status: "status",
    };
    const requestedSortField =
      typeof req.query.sortBy === "string" ? req.query.sortBy : "";
    const sortField = Object.prototype.hasOwnProperty.call(
      sortFields,
      requestedSortField,
    )
      ? sortFields[requestedSortField]
      : null;
    const sortOrder =
      typeof req.query.sortOrder === "string" &&
      req.query.sortOrder.toLowerCase() === "asc"
        ? 1
        : -1;
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status =
      typeof req.query.status === "string" ? req.query.status.trim() : "";
    const searchFilters = {};
    const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    if (status && status.toLowerCase() !== "all") {
      searchFilters.status = status;
    }

    if (search) {
      const searchRegex = {
        $regex: escapeRegex(search),
        $options: "i",
      };
      searchFilters.$or = [
        { candidateName: searchRegex },
        { jobTitle: searchRegex },
        { miscellaneousJobTitle: searchRegex },
      ];
    }

    // 1️⃣ Get jobs posted by logged-in user
    const myJobs = await Job.find(
      { userId: userId, is_del: false },
      { _id: 1 },
    );

    if (!myJobs.length) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
        pagination: {
          page,
          limit,
          totalPages: 0,
        },
      });
    }

    const jobIds = myJobs.map((job) => job._id);

    // 2️⃣ Get applicants for those jobs
    const appliedCandidates = await JobApplication.aggregate([
      {
        $match: {
          jobId: { $in: jobIds },
          // status: "applied", // ✅ only applied candidates
          isDel: false,
        },
      },
      // ✅ ADD THIS
      {
        $sort: { appliedAt: -1 },
      },

      // 🔹 User
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },

      // 🔹 Personal Details
      {
        $lookup: {
          from: "personaldetails",
          localField: "userId",
          foreignField: "userId",
          as: "personalDetails",
        },
      },
      {
        $unwind: { path: "$personalDetails", preserveNullAndEmptyArrays: true },
      },

      // 🔹 Candidate Details
      {
        $lookup: {
          from: "candidatedetails",
          localField: "userId",
          foreignField: "userId",
          as: "candidateDetails",
        },
      },
      {
        $unwind: {
          path: "$candidateDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      // 🔹 Career
      {
        $lookup: {
          from: "usercareers",
          localField: "userId",
          foreignField: "userId",
          as: "career",
        },
      },
      { $unwind: { path: "$career", preserveNullAndEmptyArrays: true } },

      // 🔹 Job Details
      {
        $lookup: {
          from: "jobpostinglists", // collection name of Job model
          localField: "jobId",
          foreignField: "_id",
          as: "jobDetails",
        },
      },
      {
        $unwind: {
          path: "$jobDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      // 🔹 Convert JobRole string → ObjectId
      {
        $addFields: {
          jobRoleObjectId: {
            $cond: {
              if: {
                $and: [
                  { $ne: ["$career.JobRole", null] },
                  { $ne: ["$career.JobRole", ""] },
                ],
              },
              then: { $toObjectId: "$career.JobRole" },
              else: null,
            },
          },
        },
      },

      // 🔹 Job Role Master
      {
        $lookup: {
          from: "list_job_roles",
          localField: "jobRoleObjectId",
          foreignField: "_id",
          as: "jobRoleData",
        },
      },
      { $unwind: { path: "$jobRoleData", preserveNullAndEmptyArrays: true } },

      // 8️⃣ Interview Feedback
      {
        $lookup: {
          from: "interviewfeedbacks", // confirm name
          localField: "_id",
          foreignField: "applicationId",
          as: "feedback",
        },
      },
      {
        $unwind: {
          path: "$feedback",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          interviewInvitationStatus: {
            $cond: {
              // 1️⃣ Check if interviewInvitationAccepted exists
              if: {
                $ne: [
                  { $ifNull: ["$interviewInvitationAccepted", null] },
                  null,
                ],
              },
              then: {
                $cond: {
                  if: { $eq: ["$interviewInvitationAccepted", true] },
                  then: "accepted",
                  else: {
                    $cond: {
                      if: { $eq: ["$interviewInvitationAccepted", false] },
                      then: "rejected",
                      else: "pending",
                    },
                  },
                },
              },
              else: {
                // 2️⃣ Only if interviewInvitationAccepted does NOT exist
                $cond: {
                  if: { $eq: ["$requestReschedule", true] },
                  then: "reschedule_request",
                  else: "pending",
                },
              },
            },
          },
        },
      },

      // ✅ SAME RESPONSE AS BEFORE
      {
        $project: {
          _id: 1,
          jobId: 1,
          userId: 1,
          status: 1,
          noticePeriod: 1,
          experienceLevel: 1,
          preferredTime: 1,
          availabilityOnSaturday: 1,
          willingToRelocate: 1,
          miscellaneousJobTitle: 1,
          candidateName: "$user.name",
          profilePicture: "$user.profilePicture",
          interviewInvitationAccepted: 1,
          skills: "$personalDetails.skills",
          currentLocation: "$candidateDetails.currentLocation",

          jobRole: "$jobRoleData.job_role",
          jobTitle: "$jobDetails.jobTitle",
          expectedSalary: "$career.expectedSalary",
          isInterviewFeedbackSubmitted: 1,
          interviewInvitationStatus: 1,
          interviewDate: 1,
          interviewTime: 1,
          // 📝 Feedback details
          feedback: {
            communicationSkillScore: "$feedback.communicationSkillScore",
            technicalSkillScore: "$feedback.technicalSkillScore",
            aptitudeScore: "$feedback.aptitudeScore",
            overallScore: "$feedback.overallScore",
            lastDrawnSalary: "$feedback.lastDrawnSalary",
            expectedSalary: "$feedback.expectedSalary",
            message: "$feedback.message",
            createdAt: "$feedback.createdAt",
            appeared: "$feedback.appeared",
          },
        },
      },
      ...(Object.keys(searchFilters).length ? [{ $match: searchFilters }] : []),
      ...(sortField ? [{ $sort: { [sortField]: sortOrder, _id: -1 } }] : []),
      {
        $facet: {
          metadata: [{ $count: "total" }],
          data: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        },
      },
    ]);

    const { metadata = [], data = [] } = appliedCandidates[0] || {};
    const totalCount = metadata[0]?.total || 0;

    console.log("is it wokring==>", data);

    return res.status(200).json({
      success: true,
      count: totalCount,
      data,
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching applied candidates:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
 */

export const getAllJobApplicantsList = async (req, res) => {
  try {
    const userId = req.userId;
    const pageValue = Number.parseInt(req.query.page, 10);
    const limitValue = Number.parseInt(req.query.limit, 10);
    const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
    const applicationId =
      typeof req.query.jobApplicationId === "string"
        ? req.query.jobApplicationId.trim()
        : "";
    const limit =
      Number.isInteger(limitValue) && limitValue > 0
        ? Math.min(limitValue, 100)
        : 100;
    const sortFields = {
      candidateName: "candidateName",
      jobTitle: "jobTitle",
      noticePeriod: "noticePeriod",
      status: "status",
    };
    const requestedSortField =
      typeof req.query.sortBy === "string" ? req.query.sortBy : "";
    const sortField = Object.prototype.hasOwnProperty.call(
      sortFields,
      requestedSortField,
    )
      ? sortFields[requestedSortField]
      : null;
    const sortOrder =
      typeof req.query.sortOrder === "string" &&
      req.query.sortOrder.toLowerCase() === "asc"
        ? 1
        : -1;
    const search =
      typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status =
      typeof req.query.status === "string" ? req.query.status.trim() : "";
    const searchFilters = {};
    const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    if (status && status.toLowerCase() !== "all") {
      searchFilters.status = status;
    }

    if (search) {
      const searchRegex = {
        $regex: escapeRegex(search),
        $options: "i",
      };
      searchFilters.$or = [
        { candidateName: searchRegex },
        { jobTitle: searchRegex },
        { miscellaneousJobTitle: searchRegex },
      ];
    }

    // 1️⃣ Get jobs posted by logged-in user
    const myJobs = await Job.find(
      { userId: userId, is_del: false },
      { _id: 1 },
    );

    if (!myJobs.length) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
        pagination: {
          page,
          limit,
          totalPages: 0,
        },
      });
    }

    const jobIds = myJobs.map((job) => job._id);
    const applicationIds = applicationId
      ? applicationId
          .split(",")
          .map((id) => new mongoose.Types.ObjectId(id.trim()))
      : [];

    // 2️⃣ Get applicants for those jobs
    const appliedCandidates = await JobApplication.aggregate([
      {
        $match: {
          jobId: { $in: jobIds },
          // status: "applied", // ✅ only applied candidates
          isDel: false,
          ...(applicationIds.length > 0
            ? { _id: { $in: applicationIds } }
            : {}),
        },
      },
      // ✅ ADD THIS
      {
        $sort: { appliedAt: -1 },
      },

      // 🔹 User
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },

      // 🔹 Personal Details
      {
        $lookup: {
          from: "personaldetails",
          localField: "userId",
          foreignField: "userId",
          as: "personalDetails",
        },
      },
      {
        $unwind: { path: "$personalDetails", preserveNullAndEmptyArrays: true },
      },

      // 🔹 Candidate Details
      {
        $lookup: {
          from: "candidatedetails",
          localField: "userId",
          foreignField: "userId",
          as: "candidateDetails",
        },
      },
      {
        $unwind: {
          path: "$candidateDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      // 🔹 Career
      {
        $lookup: {
          from: "usercareers",
          localField: "userId",
          foreignField: "userId",
          as: "career",
        },
      },
      { $unwind: { path: "$career", preserveNullAndEmptyArrays: true } },

      // 🔹 Job Details
      {
        $lookup: {
          from: "jobpostinglists", // collection name of Job model
          localField: "jobId",
          foreignField: "_id",
          as: "jobDetails",
        },
      },
      {
        $unwind: {
          path: "$jobDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      // 🔹 Convert JobRole string → ObjectId
      {
        $addFields: {
          jobRoleObjectId: {
            $cond: {
              if: {
                $and: [
                  { $ne: ["$career.JobRole", null] },
                  { $ne: ["$career.JobRole", ""] },
                ],
              },
              then: { $toObjectId: "$career.JobRole" },
              else: null,
            },
          },
        },
      },

      // 🔹 Job Role Master
      {
        $lookup: {
          from: "list_job_roles",
          localField: "jobRoleObjectId",
          foreignField: "_id",
          as: "jobRoleData",
        },
      },
      { $unwind: { path: "$jobRoleData", preserveNullAndEmptyArrays: true } },

      // 8️⃣ Interview Feedback
      {
        $lookup: {
          from: "interviewfeedbacks", // confirm name
          localField: "_id",
          foreignField: "applicationId",
          as: "feedback",
        },
      },
      {
        $unwind: {
          path: "$feedback",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          interviewInvitationStatus: {
            $cond: {
              // 1️⃣ Check if interviewInvitationAccepted exists
              if: {
                $ne: [
                  { $ifNull: ["$interviewInvitationAccepted", null] },
                  null,
                ],
              },
              then: {
                $cond: {
                  if: { $eq: ["$interviewInvitationAccepted", true] },
                  then: "accepted",
                  else: {
                    $cond: {
                      if: { $eq: ["$interviewInvitationAccepted", false] },
                      then: "rejected",
                      else: "pending",
                    },
                  },
                },
              },
              else: {
                // 2️⃣ Only if interviewInvitationAccepted does NOT exist
                $cond: {
                  if: { $eq: ["$requestReschedule", true] },
                  then: "reschedule_request",
                  else: "pending",
                },
              },
            },
          },
        },
      },

      // ✅ SAME RESPONSE AS BEFORE
      {
        $project: {
          _id: 1,
          jobId: 1,
          userId: 1,
          status: 1,
          noticePeriod: 1,
          experienceLevel: 1,
          preferredTime: 1,
          availabilityOnSaturday: 1,
          willingToRelocate: 1,
          miscellaneousJobTitle: 1,
          candidateName: "$user.name",
          profilePicture: "$user.profilePicture",
          interviewInvitationAccepted: 1,
          skills: "$personalDetails.skills",
          currentLocation: "$candidateDetails.currentLocation",

          jobRole: "$jobRoleData.job_role",
          jobTitle: "$jobDetails.jobTitle",
          expectedSalary: "$career.expectedSalary",
          isInterviewFeedbackSubmitted: 1,
          interviewInvitationStatus: 1,
          interviewDate: 1,
          interviewTime: 1,
          // 📝 Feedback details
          feedback: {
            communicationSkillScore: "$feedback.communicationSkillScore",
            technicalSkillScore: "$feedback.technicalSkillScore",
            aptitudeScore: "$feedback.aptitudeScore",
            overallScore: "$feedback.overallScore",
            lastDrawnSalary: "$feedback.lastDrawnSalary",
            expectedSalary: "$feedback.expectedSalary",
            message: "$feedback.message",
            createdAt: "$feedback.createdAt",
            appeared: "$feedback.appeared",
          },
        },
      },
      ...(Object.keys(searchFilters).length ? [{ $match: searchFilters }] : []),
      ...(sortField ? [{ $sort: { [sortField]: sortOrder, _id: -1 } }] : []),
      {
        $facet: {
          metadata: [{ $count: "total" }],
          data: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        },
      },
    ]);

    const { metadata = [], data = [] } = appliedCandidates[0] || {};
    const totalCount = metadata[0]?.total || 0;

    console.log("is it wokring==>", data);
    const candidateIds = [
      ...new Set(
        data.map((candidate) => candidate.userId?.toString()).filter(Boolean),
      ),
    ];
    const [profileProgress, minimumFillupCount] = await Promise.all([
      GetProgressBulk(candidateIds),
      getFillupProfileMinimal(candidateIds),
    ]);
    const dataWithProfileProgress = data.map((candidate) => {
      const candidateId = candidate.userId?.toString();

      return {
        ...candidate,
        profilePercentage: profileProgress[candidateId] ?? 0,
        minimumFilupcout: minimumFillupCount[candidateId] ?? 0,
      };
    });

    return res.status(200).json({
      success: true,
      count: totalCount,
      data: dataWithProfileProgress,
      pagination: {
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching applied candidates:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// Get All Job Applicants List API
export const getJobApplicantsByCandidate = async (req, res) => {
  try {
    const userId = req.userId;
    const { jobId, applicationId } = req.query;
    const jobObjectId = new mongoose.Types.ObjectId(jobId);
    const applicationObjectId = new mongoose.Types.ObjectId(applicationId);
    // 1️⃣ Get jobs posted by logged-in user
    const myJobs = await Job.find(
      { userId: userId, is_del: false, _id: jobId },
      { _id: 1 },
    );
    if (!myJobs.length) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
      });
    }

    //const jobIds = myJobs.map((job) => job._id);

    // 2️⃣ Get applicants for those jobs
    const appliedCandidates = await JobApplication.aggregate([
      {
        $match: {
          _id: applicationObjectId,
          jobId: jobObjectId,
          // status: "applied", // ✅ only applied candidates
          isDel: false,
        },
      },
      // ✅ ADD THIS
      {
        $sort: { appliedAt: -1 },
      },

      // 🔹 User
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },

      // 🔹 Personal Details
      {
        $lookup: {
          from: "personaldetails",
          localField: "userId",
          foreignField: "userId",
          as: "personalDetails",
        },
      },
      {
        $unwind: { path: "$personalDetails", preserveNullAndEmptyArrays: true },
      },

      // 🔹 Candidate Details
      {
        $lookup: {
          from: "candidatedetails",
          localField: "userId",
          foreignField: "userId",
          as: "candidateDetails",
        },
      },
      {
        $unwind: {
          path: "$candidateDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      // 🔹 Career
      {
        $lookup: {
          from: "usercareers",
          localField: "userId",
          foreignField: "userId",
          as: "career",
        },
      },
      { $unwind: { path: "$career", preserveNullAndEmptyArrays: true } },

      // 🔹 Job Details
      {
        $lookup: {
          from: "jobpostinglists", // collection name of Job model
          localField: "jobId",
          foreignField: "_id",
          as: "jobDetails",
        },
      },
      {
        $unwind: {
          path: "$jobDetails",
          preserveNullAndEmptyArrays: true,
        },
      },

      // 🔹 Convert JobRole string → ObjectId
      {
        $addFields: {
          jobRoleObjectId: {
            $cond: {
              if: {
                $and: [
                  { $ne: ["$career.JobRole", null] },
                  { $ne: ["$career.JobRole", ""] },
                ],
              },
              then: { $toObjectId: "$career.JobRole" },
              else: null,
            },
          },
        },
      },

      // 🔹 Job Role Master
      {
        $lookup: {
          from: "list_job_roles",
          localField: "jobRoleObjectId",
          foreignField: "_id",
          as: "jobRoleData",
        },
      },
      { $unwind: { path: "$jobRoleData", preserveNullAndEmptyArrays: true } },

      // 8️⃣ Interview Feedback
      {
        $lookup: {
          from: "interviewfeedbacks", // confirm name
          localField: "_id",
          foreignField: "applicationId",
          as: "feedback",
        },
      },
      {
        $unwind: {
          path: "$feedback",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $addFields: {
          interviewInvitationStatus: {
            $cond: {
              // 1️⃣ Check if interviewInvitationAccepted exists
              if: {
                $ne: [
                  { $ifNull: ["$interviewInvitationAccepted", null] },
                  null,
                ],
              },
              then: {
                $cond: {
                  if: { $eq: ["$interviewInvitationAccepted", true] },
                  then: "accepted",
                  else: {
                    $cond: {
                      if: { $eq: ["$interviewInvitationAccepted", false] },
                      then: "rejected",
                      else: "pending",
                    },
                  },
                },
              },
              else: {
                // 2️⃣ Only if interviewInvitationAccepted does NOT exist
                $cond: {
                  if: { $eq: ["$requestReschedule", true] },
                  then: "reschedule_request",
                  else: "pending",
                },
              },
            },
          },
        },
      },

      // ✅ SAME RESPONSE AS BEFORE
      {
        $project: {
          _id: 1,
          jobId: 1,
          userId: 1,
          status: 1,
          noticePeriod: 1,
          experienceLevel: 1,
          preferredTime: 1,
          availabilityOnSaturday: 1,
          willingToRelocate: 1,

          candidateName: "$user.name",
          profilePicture: "$user.profilePicture",
          interviewInvitationAccepted: 1,
          skills: "$personalDetails.skills",
          currentLocation: "$candidateDetails.currentLocation",

          jobRole: "$jobRoleData.job_role",
          jobTitle: "$jobDetails.jobTitle",
          expectedSalary: "$career.expectedSalary",
          isInterviewFeedbackSubmitted: 1,
          interviewInvitationStatus: 1,
          interviewDate: 1,
          interviewTime: 1,
          // 📝 Feedback details
          feedback: {
            communicationSkillScore: "$feedback.communicationSkillScore",
            technicalSkillScore: "$feedback.technicalSkillScore",
            aptitudeScore: "$feedback.aptitudeScore",
            overallScore: "$feedback.overallScore",
            lastDrawnSalary: "$feedback.lastDrawnSalary",
            expectedSalary: "$feedback.expectedSalary",
            message: "$feedback.message",
            createdAt: "$feedback.createdAt",
            appeared: "$feedback.appeared",
          },
        },
      },
    ]);

    console.log("is it wokring==>", appliedCandidates);

    return res.status(200).json({
      success: true,
      count: appliedCandidates.length,
      data: appliedCandidates,
    });
  } catch (error) {
    console.error("Error fetching applied candidates:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getAllJobApplicantsCount = async (req, res) => {
  try {
    const userId = req.userId;

    // Get only job IDs posted by this user
    const jobIds = await Job.find({ userId, is_del: false }, { _id: 1 }).lean();

    if (!jobIds.length) {
      return res.status(200).json({
        success: true,
        data: {
          Applied: 0,
          Shortlisted: 0,
          Interview: 0,
          Offer: 0,
          Rejected: 0,
        },
      });
    }

    const ids = jobIds.map((job) => job._id);

    // Group applications directly in MongoDB
    const result = await JobApplication.aggregate([
      {
        $match: {
          jobId: { $in: ids },
          isDel: false,
        },
      },
      {
        $group: {
          _id: null,

          applied: {
            $sum: {
              $cond: [{ $eq: ["$status", "applied"] }, 1, 0],
            },
          },

          shortlisted: {
            $sum: {
              $cond: [{ $eq: ["$status", "shortlisted"] }, 1, 0],
            },
          },

          interview: {
            $sum: {
              $cond: [{ $eq: ["$status", "invitation_sent"] }, 1, 0],
            },
          },

          offer: {
            $sum: {
              $cond: [{ $eq: ["$status", "offer_sent"] }, 1, 0],
            },
          },

          rejected: {
            $sum: {
              $cond: [{ $eq: ["$status", "rejected"] }, 1, 0],
            },
          },
        },
      },
    ]);

    const counts = result[0] || {
      applied: 0,
      shortlisted: 0,
      interview: 0,
      offer: 0,
      rejected: 0,
    };

    return res.status(200).json({
      success: true,
      data: {
        Applied: counts.applied,
        Shortlisted: counts.shortlisted,
        Interview: counts.interview,
        Offer: counts.offer,
        Rejected: counts.rejected,
      },
    });
  } catch (error) {
    console.error("Error fetching applicant counts:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getAllJobApplicantsStatusCount = async (req, res) => {
  try {
    const userId = req.userId;
    const jobIds = await Job.find({ userId, is_del: false }, { _id: 1 }).lean();
    const counts = {
      applied: 0,
      shortlisted: 0,
      invitation_sent: 0,
      offer_sent: 0,
      rejected: 0,
    };

    if (jobIds.length) {
      const ids = jobIds.map((job) => job._id);
      const result = await JobApplication.aggregate([
        {
          $match: {
            jobId: { $in: ids },
            isDel: false,
          },
        },
        {
          $group: {
            _id: null,
            applied: {
              $sum: {
                $cond: [{ $eq: ["$status", "applied"] }, 1, 0],
              },
            },
            shortlisted: {
              $sum: {
                $cond: [{ $eq: ["$status", "shortlisted"] }, 1, 0],
              },
            },
            invitation_sent: {
              $sum: {
                $cond: [{ $eq: ["$status", "invitation_sent"] }, 1, 0],
              },
            },
            offer_sent: {
              $sum: {
                $cond: [{ $eq: ["$status", "offer_sent"] }, 1, 0],
              },
            },
            rejected: {
              $sum: {
                $cond: [{ $eq: ["$status", "rejected"] }, 1, 0],
              },
            },
          },
        },
      ]);

      for (const status of Object.keys(counts)) {
        counts[status] = result[0]?.[status] || 0;
      }
    }

    return res.status(200).json({
      success: true,
      data: counts,
    });
  } catch (error) {
    console.error("Error fetching applicant status counts:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const instituteStudentAssessment = async (req, res) => {
  try {
    const userId = req.userId;

    // 1. Get only jobs posted by this institute/user
    const jobIds = await Job.find(
      {
        userId,
        is_del: false,
      },
      {
        _id: 1,
      },
    ).lean();

    if (!jobIds.length) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
      });
    }

    const ids = jobIds.map((job) => job._id);

    // 2. Get applications
    const instituteStudent = await JobApplication.aggregate([
      {
        $match: {
          jobId: { $in: ids },
          isDel: false,
        },
      },

      // Latest applications first
      {
        $sort: {
          appliedAt: -1,
        },
      },

      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "users",
        },
      },

      {
        $unwind: {
          path: "$users",
          preserveNullAndEmptyArrays: true,
        },
      },

      {
        $lookup: {
          from: "mentaltestattempts",

          let: {
            userId: "$users._id",
          },

          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    {
                      $eq: ["$userId", "$$userId"],
                    },
                    {
                      $eq: ["$is_Deleted", false],
                    },
                  ],
                },
              },
            },

            // Latest attempt first
            {
              $sort: {
                createdAt: -1,
              },
            },

            {
              $project: {
                _id: 1,
                userId: 1,
                createdAt: 1,
              },
            },
          ],

          as: "mentaltestattempts",
        },
      },

      {
        $lookup: {
          from: "attemptedmentaltestfeedbacks",

          let: {
            userId: "$users._id",
          },

          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: ["$user", "$$userId"],
                },
              },
            },

            // Latest feedback first
            {
              $sort: {
                createdAt: -1,
              },
            },

            // Only latest feedback
            {
              $limit: 1,
            },

            {
              $project: {
                _id: 1,
                user: 1,
                remarks: 1,
                scores: 1,
                createdAt: 1,
              },
            },
          ],

          as: "attemptedmentaltestfeedbacks",
        },
      },

      //  GROUP BY USER ID
      {
        $group: {
          _id: "$userId",

          // User details
          users: {
            $first: "$users",
          },

          // All jobs/applications of this student
          applications: {
            $push: {
              _id: "$_id",
              jobId: "$jobId",
              appliedAt: "$appliedAt",
            },
          },

          // Mental test attempts
          mentaltestattempts: {
            $first: "$mentaltestattempts",
          },

          // Latest feedback
          attemptedmentaltestfeedbacks: {
            $first: "$attemptedmentaltestfeedbacks",
          },
        },
      },

      // 7. Optional: sort students by latest application
      {
        $sort: {
          "applications.0.appliedAt": -1,
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      count: instituteStudent.length,
      data: instituteStudent,
    });
  } catch (error) {
    console.error("Error fetching student:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const jobSourcing = async (req, res) => {
  try {
    const userId = req.userId;

    const jobs = await Job.find(
      {
        userId,
        is_del: false,
      },
      { _id: 1 },
    ).lean();

    const data = {
      CampusDrive: {
        count: 0,
        percentage: 0,
      },
      Referrals: {
        count: 0,
        percentage: 0,
      },
      JobPortals: {
        count: 0,
        percentage: 0,
      },
      Direct: {
        count: 0,
        percentage: 0,
      },
    };

    if (!jobs.length) {
      return res.status(200).json({
        success: true,
        count: 0,
        data,
      });
    }

    const jobIds = jobs.map((job) => job._id);

    const result = await JobApplication.aggregate([
      {
        $match: {
          jobId: { $in: jobIds },
          isDel: false,
        },
      },
      {
        $group: {
          _id: "$recruitmentSources",
          count: { $sum: 1 },
        },
      },
    ]);

    /*     // Total applications
    const total = result.reduce((sum, item) => sum + item.count, 0);

    // Calculate percentage
    result.forEach((item) => {
      if (item._id && data[item._id] !== undefined) {
        data[item._id] = {
          count: item.count,
          percentage: total
            ? Number(((item.count / total) * 100).toFixed(2))
            : 0,
        };
      }
    }); */

    const total = result.reduce((sum, item) => {
      if (item._id && data[item._id] !== undefined) {
        return sum + item.count;
      }
      return sum;
    }, 0);

    result.forEach((item) => {
      if (item._id && data[item._id] !== undefined) {
        data[item._id] = {
          count: item.count,
          percentage: total
            ? Number(((item.count / total) * 100).toFixed(2))
            : 0,
        };
      }
    });

    return res.status(200).json({
      success: true,
      count: total,
      data,
    });
  } catch (error) {
    console.error("Error fetching student:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getEmployerDashboardStats = async (req, res) => {
  try {
    const userId = req.userId;

    // 1️⃣ Total jobs posted by me
    const totalJobs = await Job.countDocuments({
      userId: userId,
      is_del: false,
    });

    // Get my job IDs
    const myJobs = await Job.find(
      { userId: userId, is_del: false },
      { _id: 1 },
    );

    const jobIds = myJobs.map((job) => job._id);

    // If no jobs, return zero stats
    if (!jobIds.length) {
      return res.status(200).json({
        success: true,
        data: {
          totalJobs: 0,
          totalApplicants: 0,
          totalShortlisted: 0,
          totalRejected: 0,
        },
      });
    }

    // 2️⃣ Total applicants for my jobs
    const totalApplicants = await JobApplication.countDocuments({
      jobId: { $in: jobIds },
      isDel: false,
    });

    // 3️⃣ Total shortlisted candidates
    const totalShortlisted = await JobApplication.countDocuments({
      jobId: { $in: jobIds },
      isDel: false,
      status: "shortlisted",
    });

    // 4️⃣ Total rejected candidates
    const totalRejected = await JobApplication.countDocuments({
      jobId: { $in: jobIds },
      isDel: false,
      status: "rejected",
    });

    return res.status(200).json({
      success: true,
      data: {
        totalJobs,
        totalApplicants,
        totalShortlisted,
        totalRejected,
      },
    });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getMonthlyApplicantsStats = async (req, res) => {
  try {
    const userId = req.userId;

    // 1️⃣ Build last 6 months array
    const months = [];
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    const now = new Date();
    now.setDate(1); // normalize

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now);
      d.setMonth(d.getMonth() - i);

      months.push({
        key: `${d.getFullYear()}-${d.getMonth() + 1}`,
        month: `${monthNames[d.getMonth()]} ${d.getFullYear()}`,
        totalApplicants: 0,
      });
    }

    // 2️⃣ Get employer job IDs
    const jobs = await Job.find({ userId: userId, is_del: false }, { _id: 1 });

    const jobIds = jobs.map((job) => job._id);

    if (!jobIds.length) {
      return res.status(200).json({
        success: true,
        data: months.map(({ month, totalApplicants }) => ({
          month,
          totalApplicants,
        })),
      });
    }

    // 3️⃣ Aggregate real data
    const startDate = new Date(months[0].key + "-01");

    const stats = await JobApplication.aggregate([
      {
        $match: {
          jobId: { $in: jobIds },
          isDel: false,
          appliedAt: { $gte: startDate },
        },
      },
      {
        $addFields: {
          appliedDate: { $ifNull: ["$appliedAt", "$createdAt"] },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$appliedDate" },
            month: { $month: "$appliedDate" },
          },
          totalApplicants: { $sum: 1 },
        },
      },
    ]);

    // 4️⃣ Merge aggregation result with months list
    stats.forEach((item) => {
      const key = `${item._id.year}-${item._id.month}`;
      const index = months.findIndex((m) => m.key === key);
      if (index !== -1) {
        months[index].totalApplicants = item.totalApplicants;
      }
    });

    // 5️⃣ Final response
    return res.status(200).json({
      success: true,
      data: months.map(({ month, totalApplicants }) => ({
        month,
        totalApplicants,
      })),
    });
  } catch (error) {
    console.error("Monthly applicants stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const getMonthlyAppliedJobsStatus = async (req, res) => {
  try {
    const candidateId = req.userId;
    const candidateObjectId = new mongoose.Types.ObjectId(req.userId);

    console.log("Candidate ID:", candidateId);

    // 1️⃣ Build last 6 months array
    const months = [];
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    const now = new Date();
    now.setDate(1);

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now);
      d.setMonth(d.getMonth() - i);

      months.push({
        key: `${d.getFullYear()}-${d.getMonth() + 1}`,
        month: `${monthNames[d.getMonth()]} ${d.getFullYear()}`,
        totalAppliedJobs: 0,
      });
    }

    const [year, month] = months[0].key.split("-");
    const startDate = new Date(Date.UTC(Number(year), Number(month) - 1, 1));

    // 3️⃣ FIXED aggregation pipeline
    const stats = await JobApplication.aggregate([
      {
        // 🔹 First match only static fields
        $match: {
          userId: candidateObjectId,
          isDel: false,
        },
      },
      {
        // 🔹 Decide which date to use
        $addFields: {
          appliedDate: {
            $ifNull: ["$appliedAt", "$createdAt"],
          },
        },
      },
      {
        // 🔹 Now filter by date
        $match: {
          appliedDate: { $gte: startDate },
        },
      },
      {
        // 🔹 Group month-wise
        $group: {
          _id: {
            year: { $year: "$appliedDate" },
            month: { $month: "$appliedDate" },
          },
          totalAppliedJobs: { $sum: 1 },
        },
      },
    ]);

    // 4️⃣ Merge aggregation result with months list
    stats.forEach((item) => {
      const key = `${item._id.year}-${item._id.month}`;
      const index = months.findIndex((m) => m.key === key);
      if (index !== -1) {
        months[index].totalAppliedJobs = item.totalAppliedJobs;
      }
    });

    // 5️⃣ Final response
    return res.status(200).json({
      success: true,
      data: months.map(({ month, totalAppliedJobs }) => ({
        month,
        totalAppliedJobs,
      })),
    });
  } catch (error) {
    console.error("Candidate monthly applied jobs stats error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
