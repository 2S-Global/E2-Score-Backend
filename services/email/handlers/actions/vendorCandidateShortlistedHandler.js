import { sendMail } from "../../emailService.js";
import { vendorCandidateShortlistedTemplate } from "../../templates/vendorCandidateShortlistedTemplate.js";

export const vendorCandidateShortlistedHandler = async (job) => {
  const { name, email, companyName, jobTitle, profileUrl } = job.data;

  if (!name || !email || !companyName || !jobTitle || !profileUrl) {
    throw new Error(
      `Invalid payload for job ${job.id}: missing candidate shortlist details`,
    );
  }

  const parsedProfileUrl = new URL(profileUrl);
  if (!["http:", "https:"].includes(parsedProfileUrl.protocol)) {
    throw new Error(
      `Invalid payload for job ${job.id}: profile URL must use HTTP or HTTPS`,
    );
  }

  await sendMail({
    type: "submitrequest",
    to: email,
    subject: `Your profile has been shortlisted for ${jobTitle}`,
    html: vendorCandidateShortlistedTemplate({
      name,
      companyName,
      jobTitle,
      profileUrl: parsedProfileUrl.toString(),
    }),
  });
};
