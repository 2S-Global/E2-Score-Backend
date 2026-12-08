import { GeneralMailLayout } from "../../../utility/MailTeamplates.js";

const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

export const vendorAssociationTemplate = (name, companyName) =>
  GeneralMailLayout(`
    <p>Dear <strong>${escapeHtml(name)}</strong>,</p>
    <p>Welcome to GEISIL Job and Career Platform!</p>
    <p><strong>${escapeHtml(companyName)}</strong> has successfully added your organization as a vendor on the GEISIL Portal.</p>
  <p>To get started, a separate email containing your account login credentials and email verification link will be sent to your registered email address.</p>
    <p>Please verify your email address and use the provided login credentials to access the GEISIL Portal.</p>
    <p>We look forward to building a successful association with you!.</p>
    <p>If you need any assistance, please contact us:</p>
   <div>
      <p><strong>Email:</strong> <a href="mailto:info@geisil.com">info@geisil.com</a></p>
  </div>
    <p>Sincerely,<br />Global Employability Information Services India Limited</p>
  `);
