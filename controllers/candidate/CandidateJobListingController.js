import User from "../../models/userModel.js";
import CompanyDetails from "../../models/company_Models/companydetails.js";
import SavedJob from "../../models/SavedJob.js";
import JobPosting from "../../models/company_Models/JobPostingModel.js";
import list_job_experience_level from "../../models/ListJobExperienceLevelModel.js";
import mongoose from "mongoose";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime.js";
dayjs.extend(relativeTime);
import UserCareer from "../../models/CareerModel.js";
import list_india_cities from "../../models/monogo_query/indiaCitiesModel.js";
import JobApplication from "../../models/jobApplicationModel.js";

export const getAllJobList = async (req, res) => {
  try {
    const userId = req.userId;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const today = new Date();

    /* ===============================
       STEP 1: FETCH JOBS
    =============================== */
    const jobs = await JobPosting.find({
      status: "completed",
      is_del: false,
      jobExpiryDate: { $gte: today },
    })
      .populate("jobType", "name")
      .populate("country", "name")
      .populate("city", "city_name")
      .populate("branch", "name")
      .populate("experienceLevel", "name")
      .select(
        "_id userId jobTitle jobType jobLocationType advertiseCity advertiseCityName country city branch createdAt jobExpiryDate salary experienceLevel",
      )
      .sort({ createdAt: -1 })
      .lean();

    /* ===============================
       STEP 2: FETCH SAVED JOBS
    =============================== */
    const jobIds = jobs.map((job) => job._id);

    const appliedJobs = await JobApplication.find({
      userId,
      jobId: { $in: jobIds },
      isDel: false,
    })
      .select("jobId")
      .lean();

    const appliedJobSet = new Set(
      appliedJobs.map((item) => item.jobId.toString()),
    );

    const savedJobs = await SavedJob.find({
      userId,
      jobId: { $in: jobIds },
    })
      .select("jobId")
      .lean();

    // Convert saved job IDs to Set for fast lookup
    const savedJobSet = new Set(savedJobs.map((item) => item.jobId.toString()));

    /* ===============================
       STEP 3: FETCH COMPANIES
    =============================== */
    const employerIds = [...new Set(jobs.map((job) => job.userId?.toString()))];

    const companies = await CompanyDetails.find({
      userId: { $in: employerIds },
    })
      .select("userId name logo")
      .lean();

    const companyMap = {};
    companies.forEach((company) => {
      companyMap[company.userId.toString()] = {
        companyName: company.name || "",
        logo: company.logo || "",
      };
    });

    /* ===============================
       STEP 4: BUILD RESPONSE
    =============================== */
    const jobList = jobs.map((job) => {
      const companyInfo = companyMap[job.userId?.toString()] || {
        companyName: user?.name || "",
        logo: "",
      };

      let location = "";
      let advertiseCityName = "";

      // Remote
      if (job.jobLocationType === "remote") {
        location = "Remote";
        advertiseCityName =
          job.advertiseCity === "Yes" ? job.advertiseCityName || "" : "";
      }

      // On-site
      if (job.jobLocationType === "on-site") {
        const country = job.country?.name || "";
        const city = job.city?.city_name || "";
        location = [city, country].filter(Boolean).join(", ");
      }

      // const appliedJobs = await JobApplication.find({
      //   userId,
      //   jobId: { $in: jobIds },
      //   isDel: false,
      // })
      //   .select("jobId")
      //   .lean();

      // const appliedJobSet = new Set(
      //   appliedJobs.map((item) => item.jobId.toString())
      // );

      return {
        _id: job._id,
        jobTitle: job.jobTitle,
        jobType: job.jobType.map((t) => t.name),
        jobExperienceLevel: job?.experienceLevel?.name || "",
        jobLocationType: job.jobLocationType,
        location,
        advertiseCityName,
        salary: job.salary || "",
        createdAgo: dayjs(job.createdAt).fromNow(),
        createdDate: job.createdAt || "",
        companyName: companyInfo.companyName,
        logo: companyInfo.logo,

        // ✅ BOOKMARK FLAG
        isBookmarked: savedJobSet.has(job._id.toString()),
        isApplied: appliedJobSet.has(job._id.toString()),
      };
    });

    res.status(200).json({
      success: true,
      message: "Job listing fetched successfully.",
      data: jobList,
    });
  } catch (error) {
    console.error("Job List Error:", error);
    res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};
//front End  All Job List
export const getAllJob_List = async (req, res) => {
  try {
    // Authentication is optional
    const userId = req.userId || null;

    const today = new Date();

    /* ===============================
       STEP 1: FETCH JOBS
    =============================== */
    /*     const jobs = await JobPosting.find({
      status: "completed",
      is_del: false,
      jobExpiryDate: { $gte: today },
    })
      .populate("jobType", "name")
      .populate("country", "name")
      .populate("city", "city_name")
      .populate("branch", "name")
      .populate("experienceLevel", "name")
      .select(
        "_id userId jobTitle jobType jobLocationType advertiseCity advertiseCityName country city branch createdAt jobExpiryDate salary experienceLevel",
      )
      .sort({ createdAt: -1 })
      .lean(); */

    // Receive multiple skills from frontend
    const jobSkills = req.query.jobSkills
      ? (Array.isArray(req.query.jobSkills)
          ? req.query.jobSkills
          : req.query.jobSkills.split(",")
        )
          .map((skill) => skill.trim().toLowerCase())
          .filter(Boolean)
      : [];

    // Build optimized MongoDB query
    const jobQuery = {
      status: "completed",
      is_del: false,
      jobExpiryDate: { $gte: today },
    };

    // Apply skill filter only when skills are provided
    if (jobSkills.length > 0) {
      jobQuery.jobSkills = {
        $in: jobSkills,
      };
    }

    const jobTitle =
      typeof req.query.jobTitle === "string" ? req.query.jobTitle.trim() : "";

    if (jobTitle) {
      const escapedJobTitle = jobTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      jobQuery.jobTitle = { $regex: escapedJobTitle, $options: "i" };
    }

    const jobs = await JobPosting.find(jobQuery)
      .populate("jobType", "name")
      .populate("country", "name")
      .populate("city", "city_name")
      .populate("branch", "name")
      .populate("experienceLevel", "name")
      .select(
        "_id userId jobTitle jobType jobLocationType advertiseCity advertiseCityName country city branch createdAt jobExpiryDate salary experienceLevel",
      )
      .sort({ createdAt: -1 })
      .lean();

    /* ===============================
       STEP 2: FETCH USER-SPECIFIC DATA
       Only when user is authenticated
    =============================== */

    let appliedJobSet = new Set();
    let savedJobSet = new Set();

    if (userId) {
      const jobIds = jobs.map((job) => job._id);

      // Applied jobs
      const appliedJobs = await JobApplication.find({
        userId,
        jobId: { $in: jobIds },
        isDel: false,
      })
        .select("jobId")
        .lean();

      appliedJobSet = new Set(appliedJobs.map((item) => item.jobId.toString()));

      // Saved/bookmarked jobs
      const savedJobs = await SavedJob.find({
        userId,
        jobId: { $in: jobIds },
      })
        .select("jobId")
        .lean();

      savedJobSet = new Set(savedJobs.map((item) => item.jobId.toString()));
    }

    /* ===============================
       STEP 3: FETCH COMPANIES
    =============================== */
    const employerIds = [
      ...new Set(jobs.map((job) => job.userId?.toString()).filter(Boolean)),
    ];

    const companies = await CompanyDetails.find({
      userId: { $in: employerIds },
    })
      .select("userId name logo")
      .lean();

    const companyMap = {};

    companies.forEach((company) => {
      companyMap[company.userId.toString()] = {
        companyName: company.name || "",
        logo: company.logo || "",
      };
    });

    /* ===============================
       STEP 4: BUILD RESPONSE
    =============================== */
    const jobList = jobs.map((job) => {
      const companyInfo = companyMap[job.userId?.toString()] || {
        companyName: "",
        logo: "",
      };

      let location = "";
      let advertiseCityName = "";

      // Remote
      if (job.jobLocationType === "remote") {
        location = "Remote";

        advertiseCityName =
          job.advertiseCity === "Yes" ? job.advertiseCityName || "" : "";
      }

      // On-site
      if (job.jobLocationType === "on-site") {
        const country = job.country?.name || "";
        const city = job.city?.city_name || "";

        location = [city, country].filter(Boolean).join(", ");
      }

      return {
        _id: job._id,
        jobTitle: job.jobTitle,

        jobType: job.jobType?.map((t) => t.name) || [],

        jobExperienceLevel: job?.experienceLevel?.name || "",

        jobLocationType: job.jobLocationType,

        location,

        advertiseCityName,

        salary: job.salary || "",

        createdAgo: dayjs(job.createdAt).fromNow(),

        createdDate: job.createdAt || "",

        companyName: companyInfo.companyName,

        logo: companyInfo.logo,

        // User-specific flags
        // Authenticated user -> actual value
        // Guest user -> false
        isBookmarked: userId ? savedJobSet.has(job._id.toString()) : false,

        isApplied: userId ? appliedJobSet.has(job._id.toString()) : false,
      };
    });

    return res.status(200).json({
      success: true,
      message: "Job listing fetched successfully.",
      data: jobList,
    });
  } catch (error) {
    console.error("Job List Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

//Job Applications Not specified
export const getJobApplicationsNotspecified = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.userId);

    const job = await JobApplication.aggregate([
      {
        $match: {
          userId: userId,
          $or: [
            { noticePeriod: "Not specified" },
            { preferredTime: "Not specified" },
            { availabilityOnSaturday: "Not specified" },
            { willingToRelocate: "Not specified" },
            { experienceLevel: "Not specified" },
          ],
        },
      },
      {
        $lookup: {
          from: "jobpostinglists",
          localField: "jobId",
          foreignField: "_id",
          as: "jobposting",
        },
      },
      {
        $unwind: {
          path: "$jobposting",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "jobposting.userId",
          foreignField: "_id",
          as: "company",
        },
      },
      {
        $unwind: {
          path: "$company",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $sort: {
          createdAt: -1,
        },
      },
      {
        $limit: 1,
      },
    ]);

    return res.status(200).json({
      success: true,
      message: "Job listing fetched successfully.",
      data: job,
      length: job?.length || 0,
    });
  } catch (error) {
    console.error("Job List Error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong",
    });
  }
};

export const jobsearchFilters = async (req, res) => {
  try {
    const { keyword, city, range } = req.body;

    let cityIds = [];
    if (city) {
      const cityRecord = await list_india_cities.findById(city);

      if (!cityRecord) {
        return res.status(404).json({
          success: false,
          message: "City not found",
        });
      }

      cityIds.push(cityRecord._id);

      // If range is provided, find nearby cities within that range (in km)
      if (
        range &&
        cityRecord.location &&
        cityRecord.location.coordinates.length === 2
      ) {
        // console.log("Finding nearby cities within range:", range);

        const nearbyCities = await list_india_cities.find({
          location: {
            $nearSphere: {
              $geometry: {
                type: "Point",
                coordinates: cityRecord.location.coordinates,
              },
              $maxDistance: range * 1000,
            },
          },
          _id: { $ne: cityRecord._id },
        });

        cityIds.push(...nearbyCities.map((c) => c._id));
        // console.log("Nearby city IDs:", cityIds);
      }
    }

    res.status(200).json({
      success: true,
      message: "Job listing fetched successfully.",
      data: {},
      debug: { keyword, city, range, cityIds },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// SAVED JOB ========================================

export const saveJob = async (req, res) => {
  try {
    const userId = req.userId;
    const { jobId } = req.body;

    /* Validate user */
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    /* Validate job */
    const job = await JobPosting.findById(jobId);
    if (!job || job.is_del) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    /* Prevent duplicate save */
    const alreadySaved = await SavedJob.findOne({ userId, jobId });
    if (alreadySaved) {
      return res.status(409).json({
        success: false,
        message: "Job already saved",
      });
    }

    await SavedJob.create({
      userId,
      jobId,
    });

    return res.json({
      success: true,
      message: "Job saved successfully",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to save job",
    });
  }
};

export const removeSavedJob = async (req, res) => {
  try {
    const userId = req.userId;
    const { savedJobId } = req.body;

    const savedJob = await SavedJob.findOne({
      jobId: savedJobId,
      userId,
    });

    if (!savedJob) {
      return res.status(404).json({
        success: false,
        message: "Saved job not found",
      });
    }

    await SavedJob.deleteOne({
      jobId: savedJobId,
      userId,
    });

    return res.json({
      success: true,
      message: "Job removed from saved list",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to remove saved job",
    });
  }
};

export const getMySavedJobs = async (req, res) => {
  try {
    const userId = req.userId;

    const savedJobs = await SavedJob.find({ userId })
      .populate({
        path: "jobId",
        populate: [
          { path: "jobType", select: "name" },
          { path: "experienceLevel", select: "name" },
          { path: "branch", select: "name" },
        ],
      })
      .sort({ savedAt: -1 })
      .lean();

    const employerIds = savedJobs
      .map((item) => item.jobId?.userId)
      .filter(Boolean);

    const companies = await CompanyDetails.find({
      userId: { $in: employerIds },
    })
      .select("userId logo name")
      .lean();

    console.log("companies", companies);

    const logoMap = {};
    companies.forEach((c) => {
      logoMap[c.userId.toString()] = c.logo;
    });

    //total applied
    const totalApplied = await JobApplication.countDocuments({
      userId,
      isDel: false,
    });

    // console.log("Fetched saved jobs to see all the result:", savedJobs);

    return res.json({
      success: true,
      totalApplied,
      data: savedJobs.map((item) => ({
        savedJobId: item._id,
        savedAt: item.savedAt,
        job: {
          ...item.jobId,
          logo: logoMap[item.jobId?.userId?.toString()] || null,
          jobType: item.jobId?.jobType?.map((t) => t.name) || [],
          jobExperienceLevel: item.jobId?.experienceLevel?.name || "",
          companyName:
            companies.find(
              (c) => c.userId.toString() === item.jobId?.userId?.toString(),
            )?.name || "",
        },
      })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch saved jobs",
    });
  }
};

export const getJobsByUserIndustry = async (req, res) => {
  try {
    const userId = req.userId;

    // Fetch user career details
    const userCareer = await UserCareer.findOne({
      userId: new mongoose.Types.ObjectId(userId),
    });

    if (!userCareer) {
      return res.status(404).json({
        success: false,
        message: "User career details not found",
      });
    }

    const jobs = await JobPosting.find({
      industry: userCareer.CurrentIndustry,
    }).populate("jobType", "name");

    return res.status(200).json({
      success: true,
      currentIndustry: userCareer.CurrentIndustry,
      totalJobs: jobs.length,
      jobs,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
