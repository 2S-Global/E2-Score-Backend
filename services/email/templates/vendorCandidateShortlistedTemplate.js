import { GeneralMailLayout } from "../../../utility/MailTeamplates.js";

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

export const vendorCandidateShortlistedTemplate = ({
  name,
  companyName,
  jobTitle,
  profileUrl,
}) =>
  GeneralMailLayout(`
    <p>Dear <strong>${escapeHtml(name)}</strong>,</p>
    <p><strong>${escapeHtml(companyName)}</strong> has shortlisted your profile for <strong>${escapeHtml(jobTitle)}</strong>.</p>
    <p>Please use the secure link below to review and update your profile:</p>
    <p><a href="${escapeHtml(profileUrl)}">Review and update your profile</a></p>
    <p>This link can be used once and expires in 5 minutes. If it expires, please sign in to your account to update your profile.</p>
    <p>Best regards,<br /><strong>${escapeHtml(companyName)}</strong></p>
  `);
