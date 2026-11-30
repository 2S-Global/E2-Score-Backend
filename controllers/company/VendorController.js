import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { randomBytes } from "node:crypto";
import CompanyDetails from "../../models/company_Models/companydetails.js";
import JobPosting from "../../models/company_Models/JobPostingModel.js";
import User from "../../models/userModel.js";
import {
  VendorDetails,
  VendorSubmitRequest,
  VendorSendCandidate as VendorSendCandidateModel,
} from "../../models/VendorModel.js";
import { emailQueue } from "../../queues/emailQueue.js";
import mongoose from "mongoose";

const vendorFields = [
  "name",
  "email",
  "phone_number",
  "address",
  "contact_person_name",
  "contact_person_email",
  "contact_person_phone_number",
  "contact_person_designation",
];

const vendorSearchFields = [
  "name",
  "email",
  "phone_number",
  "contact_person_name",
  "contact_person_email",
  "contact_person_phone_number",
];

const sortFields = new Set([
  ...vendorFields,
  "status",
  "createdAt",
  "updatedAt",
]);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parsePositiveInteger = (value, fallback, maximum) => {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0
    ? Math.min(parsed, maximum)
    : null;
};

const validateVendorFields = (data = {}, required = false) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return "Request body must be an object.";
  }

  for (const field of vendorFields) {
    if (required || data[field] !== undefined) {
      if (typeof data[field] !== "string" || !data[field].trim()) {
        return `${field} is required and must be a non-empty string`;
      }
    }
  }

  if (
    data.email !== undefined &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())
  ) {
    return "A valid vendor email is required";
  }

  if (
    data.contact_person_email !== undefined &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contact_person_email.trim())
  ) {
    return "A valid contact person email is required";
  }

  return null;
};

const normalizeVendorFields = (data) =>
  Object.fromEntries(
    vendorFields
      .filter((field) => data[field] !== undefined)
      .map((field) => [
        field,
        field.endsWith("_email") || field === "email"
          ? data[field].trim().toLowerCase()
          : data[field].trim(),
      ]),
  );

export const addVendor = async (req, res) => {
  try {
    const validationError = validateVendorFields(req.body, true);
    if (validationError) {
      return res.status(422).json({ success: false, message: validationError });
    }

    const vendorData = normalizeVendorFields(req.body);
    const normalizedEmail = vendorData.email;
    const escapedEmail = escapeRegex(normalizedEmail);
    let vendorUser = await User.findOne({
      email: { $regex: `^${escapedEmail}$`, $options: "i" },
    });
    let isNewAccount = false;
    let password;

    if (vendorUser) {
      if (vendorUser.role !== 4) {
        return res.status(409).json({
          success: false,
          message:
            "This email is already associated with a non-vendor account.",
        });
      }
      if (vendorUser.is_del || vendorUser.is_active === false) {
        return res.status(409).json({
          success: false,
          message: "This vendor account is inactive.",
        });
      }
    } else {
      password = randomBytes(18).toString("base64url");
      vendorUser = await User.create({
        name: vendorData.name,
        email: normalizedEmail,
        password: await bcrypt.hash(password, 10),
        role: 4,
        self_registered: 0,
      });
      isNewAccount = true;
    }

    const existingAssociation = await VendorDetails.findOne({
      employerId: req.userId,
      userId: vendorUser._id,
    });

    if (existingAssociation && !existingAssociation.is_del) {
      return res.status(409).json({
        success: false,
        message: "This vendor is already associated with your company.",
      });
    }

    const company = await CompanyDetails.findOne({
      userId: req.userId,
      isDel: false,
    }).lean();
    const companyUser = await User.findById(req.userId).select("name").lean();
    const companyName = company?.name || companyUser?.name || "GEISIL";

    let vendor;
    if (existingAssociation) {
      Object.assign(existingAssociation, vendorData, {
        is_del: false,
        status: true,
      });
      vendor = await existingAssociation.save();
    } else {
      vendor = await VendorDetails.create({
        ...vendorData,
        userId: vendorUser._id,
        employerId: req.userId,
      });
    }

    if (isNewAccount) {
      const token = jwt.sign(
        { userId: vendorUser._id },
        process.env.JWT_SECRET,
        { expiresIn: "30d" },
      );
      await emailQueue.add("user_credentials_email", {
        name: vendorUser.name,
        email: vendorUser.email,
        password,
        token,
      });
      await emailQueue.add("vendor_association_notice", {
        name: vendorUser.name,
        email: vendorUser.email,
        companyName,
      });
    } else {
      await emailQueue.add("vendor_association_notice", {
        name: vendorUser.name,
        email: vendorUser.email,
        companyName,
      });
    }

    return res.status(isNewAccount ? 201 : 200).json({
      success: true,
      message: isNewAccount
        ? "Vendor added and login details sent."
        : "Vendor added and association notification sent.",
      data: vendor,
    });
  } catch (error) {
    console.error("Add vendor error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to add vendor." });
  }
};

export const listVendors = async (req, res) => {
  try {
    const page = parsePositiveInteger(req.query.page, 1, 1_000_000);
    //const limit = parsePositiveInteger(req.query.limit, 10, 100);
    const limit =
      req.query.limit === 0
        ? 0
        : parsePositiveInteger(req.query.limit, 10, 100);

    const sort = req.query.sort || "createdAt";
    const sortOrder = req.query.sortOrder || "desc";

    /*     if (!page || !limit) {
      return res.status(422).json({
        success: false,
        message: "page and limit must be positive integers.",
      });
    } */
    if (!sortFields.has(sort)) {
      return res.status(422).json({
        success: false,
        message: "Invalid sort field.",
      });
    }
    if (!["asc", "desc"].includes(sortOrder)) {
      return res.status(422).json({
        success: false,
        message: "sortOrder must be asc or desc.",
      });
    }
    /*    if (
      req.query.status !== undefined &&
      !["true", "false"].includes(req.query.status)
    ) {
      return res.status(422).json({
        success: false,
        message: "status must be true or false.",
      });
    } */

    const filter = {
      employerId: req.userId,
      is_del: false,
    };
    /*     if (req.query.status !== undefined) {
      filter.status = req.query.status === "true";
    } */
    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const search = new RegExp(escapeRegex(req.query.search.trim()), "i");
      filter.$or = [
        ...vendorSearchFields.map((field) => ({ [field]: search })),
      ];
    }

    const [vendors, total] = await Promise.all([
      VendorDetails.find(filter)
        .collation({ locale: "en", strength: 2 })
        .sort({
          [sort]: sortOrder === "asc" ? 1 : -1,
          _id: 1,
        })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      VendorDetails.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: vendors,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("List vendors error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to fetch vendors." });
  }
};

export const getVendor = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res
        .status(422)
        .json({ success: false, message: "Invalid vendor id." });
    }

    const vendor = await VendorDetails.findOne({
      _id: req.params.id,
      employerId: req.userId,
      is_del: false,
    }).lean();

    if (!vendor) {
      return res
        .status(404)
        .json({ success: false, message: "Vendor not found." });
    }

    return res.status(200).json({ success: true, data: vendor });
  } catch (error) {
    console.error("Get vendor error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to fetch vendor." });
  }
};

export const updateVendor = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res
        .status(422)
        .json({ success: false, message: "Invalid vendor id." });
    }

    const vendor = await VendorDetails.findOne({
      _id: req.params.id,
      employerId: req.userId,
      is_del: false,
    });
    if (!vendor) {
      return res
        .status(404)
        .json({ success: false, message: "Vendor not found." });
    }

    const body = req.body || {};
    const validationError = validateVendorFields(body);
    if (validationError) {
      return res.status(422).json({ success: false, message: validationError });
    }

    const updates = normalizeVendorFields(body);
    if (body.status !== undefined) {
      if (typeof body.status !== "boolean") {
        return res.status(422).json({
          success: false,
          message: "status must be a boolean.",
        });
      }
      updates.status = body.status;
    }
    if (!Object.keys(updates).length) {
      return res.status(422).json({
        success: false,
        message: "Provide at least one valid vendor field to update.",
      });
    }

    const sharedIdentityUpdates = {};
    if (updates.name) sharedIdentityUpdates.name = updates.name;
    if (updates.email) sharedIdentityUpdates.email = updates.email;

    if (updates.email) {
      const escapedEmail = escapeRegex(updates.email);
      const emailInUse = await User.findOne({
        _id: { $ne: vendor.userId },
        email: { $regex: `^${escapedEmail}$`, $options: "i" },
      }).select("_id");
      if (emailInUse) {
        return res.status(409).json({
          success: false,
          message: "This email is already associated with another account.",
        });
      }
    }

    if (Object.keys(sharedIdentityUpdates).length) {
      const updatedUser = await User.findOneAndUpdate(
        { _id: vendor.userId, role: 4 },
        { $set: sharedIdentityUpdates },
        { new: true, runValidators: true },
      );
      if (!updatedUser) {
        return res.status(409).json({
          success: false,
          message: "The linked vendor account could not be updated.",
        });
      }
      await VendorDetails.updateMany(
        { userId: vendor.userId },
        { $set: sharedIdentityUpdates },
      );
    }

    Object.assign(vendor, updates);
    await vendor.save();
    return res.status(200).json({
      success: true,
      message: "Vendor updated successfully.",
      data: vendor,
    });
  } catch (error) {
    console.error("Update vendor error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to update vendor." });
  }
};

export const deleteVendor = async (req, res) => {
  try {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
      return res
        .status(422)
        .json({ success: false, message: "Invalid vendor id." });
    }

    const vendor = await VendorDetails.findOneAndUpdate(
      {
        _id: req.params.id,
        employerId: req.userId,
        is_del: false,
      },
      { $set: { is_del: true } },
      { new: true },
    );
    if (!vendor) {
      return res
        .status(404)
        .json({ success: false, message: "Vendor not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Vendor removed from your company.",
    });
  } catch (error) {
    console.error("Delete vendor error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Unable to delete vendor." });
  }
};

export const vendorSubmitRequest = async (req, res) => {
  try {
    const { jobId, vendors } = req.body || {};
    if (!mongoose.isValidObjectId(jobId)) {
      return res
        .status(422)
        .json({ success: false, message: "A valid jobId is required." });
    }

    if (!Array.isArray(vendors) || vendors.length === 0) {
      return res.status(422).json({
        success: false,
        message: "At least one vendor must be submitted.",
      });
    }

    const submittedVendors = [];
    const seenVendorDetailsIds = new Set();
    for (const vendor of vendors) {
      if (
        !vendor ||
        typeof vendor !== "object" ||
        Array.isArray(vendor) ||
        !mongoose.isValidObjectId(vendor.vendorId) ||
        !mongoose.isValidObjectId(vendor.VendorDetailsId) ||
        !Number.isInteger(Number(vendor.candidateCount)) ||
        Number(vendor.candidateCount) < 1
      ) {
        return res.status(422).json({
          success: false,
          message:
            "Each vendor requires valid vendorId, VendorDetailsId, and a positive integer candidateCount.",
        });
      }

      const vendorDetailsId = String(vendor.VendorDetailsId);
      if (seenVendorDetailsIds.has(vendorDetailsId)) {
        return res.status(422).json({
          success: false,
          message: "A vendor can only be included once per submission.",
        });
      }
      seenVendorDetailsIds.add(vendorDetailsId);
      submittedVendors.push({
        vendorId: String(vendor.vendorId),
        VendorDetailsId: vendorDetailsId,
        candidateCount: Number(vendor.candidateCount),
      });
    }

    const job = await JobPosting.findOne({
      _id: jobId,
      userId: req.userId,
      is_del: false,
    })
      .populate("branch", "name")
      .lean();

    if (!job) {
      return res
        .status(404)
        .json({ success: false, message: "Job not found." });
    }

    const vendorDetails = await VendorDetails.find({
      _id: { $in: submittedVendors.map((vendor) => vendor.VendorDetailsId) },
      employerId: req.userId,
      is_del: false,
      status: true,
    }).lean();
    const vendorDetailsById = new Map(
      vendorDetails.map((vendor) => [String(vendor._id), vendor]),
    );
    const vendorUsers = await User.find({
      _id: { $in: submittedVendors.map((vendor) => vendor.vendorId) },
      role: 4,
      is_del: false,
      is_active: { $ne: false },
    })
      .select("_id")
      .lean();
    const vendorUserIds = new Set(
      vendorUsers.map((vendor) => String(vendor._id)),
    );

    const requestRecords = [];
    for (const submittedVendor of submittedVendors) {
      const vendor = vendorDetailsById.get(submittedVendor.VendorDetailsId);
      if (
        !vendor ||
        String(vendor.userId) !== submittedVendor.vendorId ||
        !vendorUserIds.has(submittedVendor.vendorId)
      ) {
        return res.status(404).json({
          success: false,
          message: "One or more selected vendors are unavailable.",
        });
      }

      requestRecords.push({
        VendorDetailsId: vendor._id,
        VendorId: vendor.userId,
        employerId: req.userId,
        jobId: job._id,
        requestId: new mongoose.Types.ObjectId().toString(),
        jobTitle: job.jobTitle,
        candidateCount: submittedVendor.candidateCount,
        vendorName: vendor.name,
        email: vendor.email,
        contact_person_name: vendor.contact_person_name,
        contact_person_email: vendor.contact_person_email,
        branch: job.branch?._id || job.branch || undefined,
      });
    }

    const requestId = new mongoose.Types.ObjectId().toString();
    requestRecords.forEach((record) => {
      record.requestId = requestId;
    });

    const savedRequests = await VendorSubmitRequest.insertMany(requestRecords);
    const company = await CompanyDetails.findOne({
      userId: req.userId,
      isDel: false,
    })
      .select("name")
      .lean();
    const companyUser = await User.findById(req.userId).select("name").lean();
    const companyName =
      company?.name?.trim() || companyUser?.name?.trim() || "GEISIL";
    const mailJobs = [];
    for (const request of savedRequests) {
      const recipients = new Map([
        [request.email, request.vendorName],
        [request.contact_person_email, request.contact_person_name],
      ]);
      for (const [email, recipientName] of recipients) {
        if (email) {
          mailJobs.push(
            emailQueue.add("vendor_submit_request", {
              email,
              recipientName,
              jobTitle: request.jobTitle,
              candidateCount: request.candidateCount,
              requestId,
              branchName: job.branch?.name || "",
              companyName,
            }),
          );
        }
      }
    }

    try {
      await Promise.all(mailJobs);
    } catch (error) {
      console.error("Vendor request saved but email queueing failed:", error);
      return res.status(503).json({
        success: false,
        message:
          "Vendor requests were saved, but one or more email notifications could not be queued.",
        requestId,
        data: savedRequests,
      });
    }

    return res.status(201).json({
      success: true,
      message: "Vendor requests submitted and notifications queued.",
      requestId,
      data: savedRequests,
    });
  } catch (error) {
    console.error("Submit vendor request error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to submit vendor requests.",
    });
  }
};

export const vendorSubmitRequestlist = async (req, res) => {
  try {
    const page = parsePositiveInteger(req.query.page, 1, 1_000_000);
    const limit = parsePositiveInteger(req.query.limit, 10, 100);

    if (!page || !limit) {
      return res.status(422).json({
        success: false,
        message: "page and limit must be positive integers.",
      });
    }

    const sortFields = new Set([
      "requestId",
      "jobTitle",
      "candidateCount",
      "sharedCandidate",
      "vendorName",
      "email",
      "contact_person_name",
      "contact_person_email",
      "contact_person_phone_number",
      "branch",
      "sharedCandidateDate",
      "createdAt",
      "updatedAt",
    ]);

    const sort = req.query.sort || "createdAt";
    const sortOrder = req.query.sortOrder || "desc";

    if (!sortFields.has(sort)) {
      return res.status(422).json({
        success: false,
        message: "Invalid sort field.",
      });
    }

    if (!["asc", "desc"].includes(sortOrder)) {
      return res.status(422).json({
        success: false,
        message: "sortOrder must be asc or desc.",
      });
    }

    const filter = {
      employerId: req.userId,
      is_del: false,
    };

    if (typeof req.query.search === "string" && req.query.search.trim()) {
      const search = new RegExp(escapeRegex(req.query.search.trim()), "i");

      filter.$or = [
        { jobTitle: search },
        { vendorName: search },
        { email: search },
        { contact_person_name: search },
        { contact_person_email: search },
      ];
    }

    console.log("filter=====================>", filter);

    const [requests, total] = await Promise.all([
      VendorSubmitRequest.find(filter)
        .populate({
          path: "VendorDetailsId",
          select:
            "contact_person_name contact_person_email contact_person_phone_number",
        })
        .collation({ locale: "en", strength: 2 })
        .sort({
          [sort]: sortOrder === "asc" ? 1 : -1,
          _id: 1,
        })

        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      VendorSubmitRequest.countDocuments(filter),
    ]);

    const formattedRequests = requests.map((item) => ({
      ...item,

      // Prefer VendorDetails values, otherwise use VendorSubmitRequest values
      contact_person_name: item.VendorDetailsId?.contact_person_name || "",

      contact_person_email: item.VendorDetailsId?.contact_person_email || "",

      contact_person_phone_number:
        item.VendorDetailsId?.contact_person_phone_number || "",
    }));

    return res.status(200).json({
      success: true,
      data: formattedRequests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("List vendor submit requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch vendor submit requests.",
    });
  }
};

export const updateVendorSubmitRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { candidateCount } = req.body;

    // Validate MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID",
      });
    }

    // Validate candidateCount
    if (!Number.isInteger(candidateCount) || candidateCount < 1) {
      return res.status(400).json({
        success: false,
        message: "Candidate count must be a positive integer",
      });
    }

    // Find existing request
    const existingRequest = await VendorSubmitRequest.findOne({
      _id: id,
      employerId: req.userId,
      is_del: false,
    });

    if (!existingRequest) {
      return res.status(404).json({
        success: false,
        message: "Vendor submit request not found",
      });
    }

    // Candidate count cannot be less than sharedCandidate
    if (candidateCount < (existingRequest.sharedCandidate || 0)) {
      return res.status(400).json({
        success: false,
        message: `Candidate count cannot be less than already shared candidates (${existingRequest.sharedCandidate})`,
      });
    }

    // Update only candidateCount
    existingRequest.candidateCount = candidateCount;
    await existingRequest.save();

    return res.status(200).json({
      success: true,
      message: "Candidate count updated successfully",
      data: existingRequest,
    });
  } catch (error) {
    console.error("Update VendorSubmitRequest:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const deleteVendorSubmitRequest = async (req, res) => {
  try {
    const { id } = req.params;
    // Validate MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID",
      });
    }
    const deletedRequest = await VendorSubmitRequest.findOneAndUpdate(
      {
        _id: id,
        employerId: req.userId,
        is_del: false,
      },
      {
        $set: { is_del: true },
      },
      {
        new: true,
      },
    );
    if (!deletedRequest) {
      return res.status(404).json({
        success: false,
        message: "Vendor submit request not found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "Vendor submit request deleted successfully",
    });
  } catch (error) {
    console.error("Delete VendorSubmitRequest:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
export const getSharedCandidate = async (req, res) => {
  try {
    const { sRId, sort = "createdAt", sortOrder = "desc" } = req.query;

    if (!sRId) {
      return res.status(400).json({
        success: false,
        message: "sRId is required.",
      });
    }

    if (
      typeof sRId !== "string" ||
      !mongoose.Types.ObjectId.isValid(sRId) ||
      !/^[0-9a-fA-F]{24}$/.test(sRId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid sRId format.",
      });
    }

    const sortFields = {
      currentStatus: "currentStatus",
      phone_number: "candidateDetails.phone_number",
      createdAt: "createdAt",
      name: "candidateDetails.name",
      email: "candidateDetails.email",
    };

    const sortField = sortFields[sort] || "createdAt";
    const order = sortOrder === "asc" ? 1 : -1;

    const userId = req.userId;
    const requestObjectId = new mongoose.Types.ObjectId(sRId);
    const userObjectId = new mongoose.Types.ObjectId(userId);

    const candidates = await VendorSendCandidateModel.aggregate([
      {
        $match: {
          VendorSubmitRequestId: requestObjectId,
          is_del: false,
          employerId: userObjectId,
        },
      },
      {
        $lookup: {
          from: "vendorcandidates",
          localField: "CandidateId",
          foreignField: "CandidateId",
          as: "candidateDetails",
        },
      },
      {
        $unwind: {
          path: "$candidateDetails",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $lookup: {
          from: "jobpostinglists",
          let: { jobId: "$jobId" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$_id", "$$jobId"] },
              },
            },
            {
              $project: {
                _id: 1,
                jobTitle: 1,
              },
            },
          ],
          as: "jobpost",
        },
      },
      {
        $unwind: {
          path: "$jobpost",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $sort: {
          [sortField]: order,
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      data: candidates,
    });
  } catch (error) {
    console.error("List candidates error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch candidates.",
    });
  }
};
