import { db } from '../../firebase_config';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';

/**
 * Generate a random 4-digit verification code
 */
export function generateVerificationCode() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

/**
 * Store verification code in Firestore with expiration
 * @param {string} email - User's email address
 * @param {string} code - 4-digit verification code
 * @returns {Promise<void>}
 */
export async function storeVerificationCode(email, code) {
  const normalizedEmail = email.trim().toLowerCase();
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + 10); // Code expires in 10 minutes

  await setDoc(doc(db, 'verificationCodes', normalizedEmail), {
    code,
    email: normalizedEmail,
    expiresAt: expiresAt.toISOString(),
    createdAt: serverTimestamp(),
  });
}

/**
 * Verify the code entered by the user
 * @param {string} email - User's email address
 * @param {string} code - Code entered by user
 * @returns {Promise<{valid: boolean, error?: string}>}
 */
export async function verifyCode(email, code) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const docRef = doc(db, 'verificationCodes', normalizedEmail);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      return { valid: false, error: 'No verification code found. Please request a new one.' };
    }

    const data = docSnap.data();
    const now = new Date();
    const expiresAt = new Date(data.expiresAt);

    if (now > expiresAt) {
      return { valid: false, error: 'Verification code has expired. Please request a new one.' };
    }

    if (data.code !== code.trim()) {
      return { valid: false, error: 'Invalid verification code. Please try again.' };
    }

    return { valid: true };
  } catch (error) {
    console.log('[EmailVerification] Error verifying code:', error?.message || error);
    return { valid: false, error: 'Failed to verify code. Please try again.' };
  }
}

/**
 * Send verification code via email using a cloud function
 * This is a placeholder - you'll need to implement a Firebase Cloud Function
 * or use a third-party email service like SendGrid, AWS SES, etc.
 *
 * @param {string} email - User's email address
 * @param {string} code - 4-digit verification code
 * @returns {Promise<boolean>} - true if email sent successfully
 */
export async function sendVerificationEmail(email, code) {
  try {
    // Store the code in Firestore first
    await storeVerificationCode(email, code);

    // For development: Show alert with the code since email isn't configured yet
    // In production, replace this with actual email sending logic
    if (__DEV__) {
      console.log(`[EmailVerification] ⚠️ DEVELOPMENT MODE ⚠️`);
      console.log(`[EmailVerification] Verification code for ${email}: ${code}`);
      console.log('[EmailVerification] Code stored in Firestore. In production, implement actual email sending.');

      // Import Alert to show the code to the user in development
      const { Alert } = require('react-native');
      Alert.alert(
        'Development Mode - Verification Code',
        `Your verification code is: ${code}\n\nThis code has been stored in Firestore. In production, this will be sent via email.`,
        [{ text: 'OK' }]
      );
    }

    // TODO: Implement actual email sending for production
    // Option 1: Firebase Cloud Function with SendGrid/Nodemailer
    // Option 2: Call your backend API endpoint
    // Option 3: Use Firebase Extensions (Trigger Email)

    // For now, return true (development mode)
    // In production, only return true if email was actually sent
    return true;
  } catch (error) {
    console.log('[EmailVerification] Failed to send email:', error?.message || error);
    return false;
  }
}

/**
 * Delete verification code after successful verification
 * @param {string} email - User's email address
 */
export async function deleteVerificationCode(email) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    await setDoc(doc(db, 'verificationCodes', normalizedEmail), {
      code: null,
      deletedAt: serverTimestamp(),
    }, { merge: true });
  } catch (error) {
    console.log('[EmailVerification] Failed to delete code:', error?.message || error);
  }
}
