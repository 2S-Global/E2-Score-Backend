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

export const vendorSubmitRequestTemplate = ({
  recipientName,
  jobTitle,
  candidateCount,
  requestId,
  branchName,
  companyName,
}) =>
  GeneralMailLayout(`
   <p>
    Dear <strong>${escapeHtml(recipientName)}</strong>,
  </p>

  <p>
    We would like to inform you that a candidate request has been submitted for
    the position of <strong>${escapeHtml(jobTitle)}</strong>.
  </p>

  <p>Please find the request details below:</p>

  <p>
    <strong>Job Position:</strong> ${escapeHtml(jobTitle)}
    <br />
    <strong>Number of Candidates Requested:</strong> ${escapeHtml(candidateCount)}
  </p>

  <p>
    We kindly request you to review the request and proceed with the necessary
    arrangements.
  </p>

  <p>
    Should you require any additional information or clarification, please feel
    free to contact us.
  </p>

  <p>Thank you for your attention and cooperation.</p>

  <p>
    Sincerely,
    <br />
    <strong>${escapeHtml(companyName)}</strong>
  </p>
  `);
