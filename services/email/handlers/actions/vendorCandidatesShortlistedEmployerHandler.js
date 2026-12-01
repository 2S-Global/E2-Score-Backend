import { sendMail } from "../../emailService.js";
import { vendorCandidatesShortlistedEmployerTemplate } from "../../templates/vendorCandidatesShortlistedEmployerTemplate.js";

export const vendorCandidatesShortlistedEmployerHandler = async (job) => {
  const {
    email,
    recipientName,
    vendorName,
    companyName,
    jobTitle,
    candidateCount,
  } = job.data;

  if (
    !email ||
    !recipientName ||
    !vendorName ||
    !companyName ||
    !jobTitle ||
    !Number.isInteger(candidateCount) ||
    candidateCount < 1
  ) {
    throw new Error(
      `Invalid payload for job ${job.id}: missing vendor shortlist details`,
    );
  }

  await sendMail({
    type: "submitrequest",
    to: email,
    subject: `${candidateCount} candidates shortlisted for ${jobTitle}`,
    html: vendorCandidatesShortlistedEmployerTemplate({
      recipientName,
      vendorName,
      companyName,
      jobTitle,
      candidateCount,
    }),
  });
};
