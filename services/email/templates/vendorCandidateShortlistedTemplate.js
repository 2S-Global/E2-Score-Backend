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
   <p>
    Dear <strong>${escapeHtml(name)}</strong>,
  </p>

  <p>
    We are pleased to inform you that
    <strong>${escapeHtml(companyName)}</strong> has shortlisted your profile for
    the position of <strong>${escapeHtml(jobTitle)}</strong>.
  </p>

  <p>
    To proceed with the recruitment process, we kindly request you to review
    your profile and update any necessary information using the secure link
    below:
  </p>

  <p>
    <a href="${escapeHtml(profileUrl)}">Review and Update Your Profile</a>
  </p>

  <p>
    <strong>Important:</strong> This secure link is valid for one-time use only.
    If the link is no longer valid, please sign in to your account to review and
    update your profile.
  </p>

  <p>
    Thank you for your interest. We appreciate your cooperation and look forward
    to proceeding with the next steps in the recruitment process.
  </p>

  <p>
    Best regards,
    <br />
    <strong>${escapeHtml(companyName)}</strong>
  </p>
  `);
