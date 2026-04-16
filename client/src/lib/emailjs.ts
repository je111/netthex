import emailjs from '@emailjs/browser';

// Initialize EmailJS with your public key
// Get your public key from: https://console.emailjs.com/
emailjs.init(import.meta.env.VITE_EMAILJS_PUBLIC_KEY || 'YOUR_PUBLIC_KEY');

export const emailConfig = {
  serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID || 'YOUR_SERVICE_ID',
  templateId: import.meta.env.VITE_EMAILJS_TEMPLATE_ID || 'YOUR_TEMPLATE_ID',
};

/**
 * Send verification email with code
 * @param email - User email address
 * @param code - Verification code (6 digits)
 * @param userName - User name (optional)
 */
export async function sendVerificationEmail(
  email: string,
  code: string,
  userName: string = 'User'
) {
  try {
    const response = await emailjs.send(
      emailConfig.serviceId,
      emailConfig.templateId,
      {
        to_email: email,
        name: userName,
        code: code,
      }
    );

    console.log('Email sent successfully:', response.status);
    return true;
  } catch (error) {
    console.error('Failed to send email:', error);
    throw new Error('Impossible d\'envoyer l\'email de vérification');
  }
}

/**
 * Generate a random 6-digit verification code
 */
export function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}
