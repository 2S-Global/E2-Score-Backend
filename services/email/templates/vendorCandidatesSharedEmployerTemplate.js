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

export const vendorCandidatesSharedEmployerTemplate = ({
  employerName,
  vendorName,
  companyName,
  jobTitle,
  candidateCount,
}) =>
  GeneralMailLayout(`
     <p>
    Dear <strong>${escapeHtml(employerName)}</strong>,
  </p>

  <p>
    We are pleased to inform you that
    <strong>${escapeHtml(vendorName)}</strong> has successfully submitted
    <strong>${escapeHtml(candidateCount)}</strong> candidate(s) to
    <strong>${escapeHtml(companyName)}</strong> for the position of
    <strong>${escapeHtml(jobTitle)}</strong>.
  </p>

  <p>
    We kindly request you to review the submitted candidate profiles and
    evaluate their qualifications and experience against your hiring
    requirements. If the candidates meet your expectations, your recruitment
    team may proceed with the next steps in the selection process.
  </p>

  <p>We would appreciate your feedback and look forward to hearing from you.</p>

  <p>
    Best regards,
    <br />
    <strong>${escapeHtml(vendorName)}</strong>
  </p>
  `);
