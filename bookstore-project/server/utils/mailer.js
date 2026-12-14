const nodemailer = require("nodemailer");

// Sends mail through SMTP when SMTP_HOST is set (any provider: Gmail, Resend, Brevo, Mailtrap...).
// Without SMTP, development prints the message to the console instead.
const transport = process.env.SMTP_HOST
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
    })
  : null;

async function sendMail({ to, subject, text }) {
  if (transport) {
    await transport.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
    return true;
  }
  if (process.env.NODE_ENV !== "production") {
    console.log(`\n📧 (no SMTP configured) To: ${to}\nSubject: ${subject}\n${text}\n`);
  } else {
    console.warn("⚠️  SMTP is not configured, so an email could not be sent. Set SMTP_HOST in the environment.");
  }
  return false;
}

module.exports = { sendMail };
