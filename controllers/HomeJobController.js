import { CareerOpportunities, popularRoles } from "../models/HomeJob.js";
import { apiResponse } from "../utility/apiResponse.js";

export const CreateCareerOpportunity = async (req, res) => {
  const { title, subtitle, skills, iconColor, icon, backgroundColor } = req.body;

  try {
    const response = await CareerOpportunities.create({
      title,
      subtitle,
      skills,
      iconColor,
      icon,
      backgroundColor,
    });

    if (!response) {
      return apiResponse(res, 400, false, "Failed to add career opportunity");
    }

    return apiResponse(
      res,
      200,
      true,
      "Career opportunity added successfully",
      response,
    );
  } catch (error) {
    return apiResponse(
      res,
      500,
      false,
      "Internal Server Error",
      error.message,
    );
  }
};

export const GetCareerOpportunities = async (req, res) => {
  try {
    const response = await CareerOpportunities.find({ isdel: false });

    if (!response) {
      return apiResponse(res, 400, false, "Failed to get career opportunities");
    }

    return apiResponse(
      res,
      200,
      true,
      "Career opportunities fetched successfully",
      response,
    );
  } catch (error) {
    return apiResponse(
      res,
      500,
      false,
      "Internal Server Error",
      error.message,
    );
  }
};

export const UpdateCareerOpportunity = async (req, res) => {
  const { title, subtitle, skills, iconColor, icon, backgroundColor } = req.body;

  try {
    const response = await CareerOpportunities.findByIdAndUpdate(
      req.params.id,
      { title, subtitle, skills, iconColor, icon, backgroundColor },
      { new: true, runValidators: true },
    );

    if (!response) {
      return apiResponse(res, 400, false, "Failed to update career opportunity");
    }

    return apiResponse(
      res,
      200,
      true,
      "Career opportunity updated successfully",
      response,
    );
  } catch (error) {
    return apiResponse(
      res,
      500,
      false,
      "Internal Server Error",
      error.message,
    );
  }
};

export const DeleteCareerOpportunity = async (req, res) => {
  try {
    const response = await CareerOpportunities.findByIdAndUpdate(
      req.params.id,
      { isdel: true },
      { new: true },
    );

    if (!response) {
      return apiResponse(res, 400, false, "Failed to delete career opportunity");
    }

    return apiResponse(
      res,
      200,
      true,
      "Career opportunity deleted successfully",
      response,
    );
  } catch (error) {
    return apiResponse(
      res,
      500,
      false,
      "Internal Server Error",
      error.message,
    );
  }
};

export const CreatePopularRole = async (req, res) => {
  const { title, subtitle, skills, iconColor, icon, backgroundColor } = req.body;

  try {
    const response = await popularRoles.create({
      title,
      subtitle,
      skills,
      iconColor,
      icon,
      backgroundColor,
    });

    if (!response) {
      return apiResponse(res, 400, false, "Failed to add popular role");
    }

    return apiResponse(
      res,
      200,
      true,
      "Popular role added successfully",
      response,
    );
  } catch (error) {
    return apiResponse(
      res,
      500,
      false,
      "Internal Server Error",
      error.message,
    );
  }
};

export const GetPopularRoles = async (req, res) => {
  try {
    const response = await popularRoles.find({ isdel: false });

    if (!response) {
      return apiResponse(res, 400, false, "Failed to get popular roles");
    }

    return apiResponse(
      res,
      200,
      true,
      "Popular roles fetched successfully",
      response,
    );
  } catch (error) {
    return apiResponse(
      res,
      500,
      false,
      "Internal Server Error",
      error.message,
    );
  }
};

export const UpdatePopularRole = async (req, res) => {
  const { title, subtitle, skills, iconColor, icon, backgroundColor } = req.body;

  try {
    const response = await popularRoles.findByIdAndUpdate(
      req.params.id,
      { title, subtitle, skills, iconColor, icon, backgroundColor },
      { new: true, runValidators: true },
    );

    if (!response) {
      return apiResponse(res, 400, false, "Failed to update popular role");
    }

    return apiResponse(
      res,
      200,
      true,
      "Popular role updated successfully",
      response,
    );
  } catch (error) {
    return apiResponse(
      res,
      500,
      false,
      "Internal Server Error",
      error.message,
    );
  }
};

export const DeletePopularRole = async (req, res) => {
  try {
    const response = await popularRoles.findByIdAndUpdate(
      req.params.id,
      { isdel: true },
      { new: true },
    );

    if (!response) {
      return apiResponse(res, 400, false, "Failed to delete popular role");
    }

    return apiResponse(
      res,
      200,
      true,
      "Popular role deleted successfully",
      response,
    );
  } catch (error) {
    return apiResponse(
      res,
      500,
      false,
      "Internal Server Error",
      error.message,
    );
  }
};
