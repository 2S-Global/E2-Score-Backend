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

export const vendorCandidatesShortlistedEmployerTemplate = ({
  recipientName,
  vendorName,
  companyName,
  jobTitle,
  candidateCount,
}) =>
  GeneralMailLayout(`
    <p>Dear <strong>${escapeHtml(recipientName)}</strong>,</p>
    <p><strong>${escapeHtml(candidateCount)}</strong> candidate(s) submitted by <strong>${escapeHtml(vendorName)}</strong> have been shortlisted by <strong>${escapeHtml(companyName)}</strong> for <strong>${escapeHtml(jobTitle)}</strong>.</p>
    <p>Thank you for sharing these candidates with us.</p>
    <p>Best regards,<br /><strong>${escapeHtml(companyName)}</strong></p>
  `);
