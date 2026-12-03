import Progress from "../../models/progressmodel.js";
import UserCareer from "../../models/CareerModel.js";
import ResumeDetails from "../../models/resumeDetailsModels.js";
import Employment from "../../models/Employment.js";
import User from "../../models/userModel.js";
import personalDetails from "../../models/personalDetails.js";
import UserEducation from "../../models/userEducationModel.js";
import CandidateDetails from "../../models/CandidateDetailsModel.js";

export const GetProgressBulk = async (userIds) => {
  const [
    careers,
    resumes,
    employments,
    users,
    personals,
    educations,
    progresses,
  ] = await Promise.all([
    UserCareer.find({
      userId: { $in: userIds },
      isDel: false,
    }).lean(),

    ResumeDetails.find({
      user: { $in: userIds },
      isDel: false,
    }).lean(),

    Employment.find({
      user: { $in: userIds },
      isDel: false,
    }).lean(),

    User.find({
      _id: { $in: userIds },
      isDel: false,
    }).lean(),

    personalDetails
      .find({
        user: { $in: userIds },
        isDel: false,
      })
      .lean(),

    UserEducation.find({
      userId: { $in: userIds },
      isDel: false,
    }).lean(),

    Progress.find({}).lean(),
  ]);

  // Create lookup maps
  const careerMap = new Map(careers.map((x) => [String(x.userId), x]));
  const resumeMap = new Map(resumes.map((x) => [String(x.user), x]));
  const employmentMap = new Map(employments.map((x) => [String(x.user), x]));
  const userMap = new Map(users.map((x) => [String(x._id), x]));
  const personalMap = new Map(personals.map((x) => [String(x.user), x]));
  const educationMap = new Map(educations.map((x) => [String(x.userId), x]));

  // Progress lookup
  const progressMap = new Map(
    progresses.map((x) => [x.section_name, x.progress_percentage]),
  );

  const getProgressValue = (sections) => {
    let total = 5;

    sections.forEach((section) => {
      total += progressMap.get(section) || 0;
    });

    return total;
  };

  const result = {};

  for (const userId of userIds) {
    const id = String(userId);

    const career = careerMap.get(id);
    const resume = resumeMap.get(id);
    const employment = employmentMap.get(id);
    const user = userMap.get(id);
    const personal = personalMap.get(id);
    const education = educationMap.get(id);

    const sections = [];

    if (career) {
      if (career.location?.length) sections.push("desired_job_location");

      if (career.CurrentDepartment?.length) sections.push("Department");

      if (career.CurrentIndustry?.length) sections.push("Industry type");
    }

    if (user?.numberVerified) sections.push("verified_mobile");

    if (resume) sections.push("resume");

    if (employment)
      sections.push("previous_company name and job title", "Job profile");

    if (user?.profilePicture?.length) sections.push("Upload photo");

    if (personal) {
      sections.push("Personal details");

      if (personal.skills?.length) sections.push("Key skills");

      if (personal.resumeHeadline?.length) sections.push("Resume headline");

      if (personal.languageProficiency?.length)
        sections.push("Language proficiency");

      if (personal.profileSummary?.length) sections.push("Profile summary");
    }

    if (education) sections.push("Education");

    result[id] = getProgressValue(sections);
  }

  return result;
};

export const getFillupProfile = async (userIds) => {
  const [
    careers,
    resumes,
    employments,
    users,
    personals,
    educations,
    candidateDetails,
  ] = await Promise.all([
    UserCareer.find({
      userId: { $in: userIds },
      isDel: false,
    })
      .select("userId location CurrentDepartment CurrentIndustry")
      .lean(),

    ResumeDetails.find({
      user: { $in: userIds },
      isDel: false,
    })
      .select("user")
      .lean(),

    Employment.find({
      user: { $in: userIds },
      isDel: false,
    })
      .select("user")
      .lean(),

    User.find({
      _id: { $in: userIds },
      isDel: false,
    })
      .select("_id numberVerified profilePicture")
      .lean(),

    personalDetails
      .find({
        user: { $in: userIds },
        isDel: false,
      })
      .select("user skills resumeHeadline languageProficiency profileSummary")
      .lean(),

    UserEducation.find({
      userId: { $in: userIds },
      isDel: false,
    })
      .select("userId")
      .lean(),
    CandidateDetails.find({
      userId: { $in: userIds },
      isDel: false,
    })
      .select("userId dob")
      .lean(),
  ]);

  const progressMap = {};

  userIds.forEach((userId) => {
    progressMap[userId.toString()] = 0;
  });

  const addProgress = (userId, count = 1) => {
    const id = userId?.toString();

    if (id && progressMap[id] !== undefined) {
      progressMap[id] += count;
    }
  };

  careers.forEach((career) => {
    if (career.location?.length) addProgress(career.userId);
    if (career.CurrentDepartment?.length) addProgress(career.userId);
    if (career.CurrentIndustry?.length) addProgress(career.userId);
  });

  users.forEach((user) => {
    if (user.numberVerified) addProgress(user._id);
    if (user.profilePicture?.length) addProgress(user._id);
  });

  resumes.forEach((resume) => addProgress(resume.user));

  employments.forEach((employment) => {
    addProgress(employment.user, 2);
  });

  personals.forEach((personal) => {
    addProgress(personal.user);

    if (personal.skills?.length) addProgress(personal.user);
    if (personal.resumeHeadline?.length) addProgress(personal.user);
    if (personal.languageProficiency?.length) addProgress(personal.user);
    if (personal.profileSummary?.length) addProgress(personal.user);
  });

  educations.forEach((education) => {
    addProgress(education.userId);
  });
  candidateDetails.forEach((user) => {
    if (user.dob) addProgress(user.userId);
  });
  return progressMap;
};

export const getFillupProfileMinimal = async (userIds) => {
  const [educations, candidateDetails] = await Promise.all([
    UserEducation.find({
      userId: { $in: userIds },
      isDel: false,
    })
      .select("userId")
      .lean(),
    CandidateDetails.find({
      userId: { $in: userIds },
      isDel: false,
    })
      .select("userId dob fatherName currentLocation")
      .lean(),
  ]);

  const progressMap = {};

  userIds.forEach((userId) => {
    progressMap[userId.toString()] = 0;
  });

  const addProgress = (userId, count = 1) => {
    const id = userId?.toString();

    if (id && progressMap[id] !== undefined) {
      progressMap[id] += count;
    }
  };

  educations.forEach((education) => {
    addProgress(education.userId);
  });
  candidateDetails.forEach((user) => {
    addProgress(user.userId);
    if (user.dob) addProgress(user.userId);
    if (user.fatherName) addProgress(user.userId);
    if (user.currentLocation) addProgress(user.userId);
  });
  return progressMap;
};
