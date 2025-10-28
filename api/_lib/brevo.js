import * as Brevo from '@getbrevo/brevo';

const apiInstance = new Brevo.TransactionalEmailsApi();

// Set API key
let apiKey = apiInstance.authentications['apiKey'];
apiKey.apiKey = process.env.BREVO_API_KEY;

export const sendEmail = async (toEmail, toName, subject, htmlContent) => {
  const sendSmtpEmail = new Brevo.SendSmtpEmail();

  sendSmtpEmail.subject = subject;
  sendSmtpEmail.htmlContent = htmlContent;
  // !! IMPORTANT: Replace this with your verified sender email from Brevo !!
  sendSmtpEmail.sender = { name: "Hostel Admin", email: "mzrsab@gmail.com" }; 
  sendSmtpEmail.to = [{ email: toEmail, name: toName }];

  try {
    const data = await apiInstance.sendTransacEmail(sendSmtpEmail);
    console.log('Email sent successfully. API response: ', JSON.stringify(data));
    return data;
  } catch (error) {
    console.error('Brevo email error:', error.message);
    // Don't throw error, just log it. The main function should continue.
  }
};