import { GeneralMailLayout } from "../../../utility/MailTeamplates.js";
export const userCredentialsTemplate = (name, email, password, token) =>
  GeneralMailLayout(`
  <p>Dear <strong>${name}</strong>,</p>

<p>Welcome to <strong>GEISIL</strong>!</p>

<p>
  Thank you for registering with GEISIL. We are pleased to inform you
  that your account has been successfully created.
</p>

<p><strong>Your Account Credentials:</strong></p>

<ul>
  <li><strong>Email Address:</strong> ${email}</li>
  <li><strong>Password:</strong> ${password}</li>
</ul>

<p><strong>Email Verification:</strong></p>

<p>
  To activate your account and complete the registration process,
  please verify your email address by clicking the link below:
</p>

<p>
  <a href="${process.env.CLIENT_BASE_URL}/api/auth/verify-email/${token}">
    Verify Your Email Address
  </a>
</p>

<p>
  Should you require any assistance or have any queries, please feel
  free to contact our support team:
</p>

<ul>
  <li><strong>Email:</strong> info@geisil.com</li>
</ul>

<p>
  We sincerely appreciate your registration and look forward to
  providing you with our services.
</p>

<p>
  Best Regards,<br />
  <strong>Team GEISIL</strong><br />
  Global Employability Information Services India Limited
</p>
   
`);
