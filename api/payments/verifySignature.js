import { authMiddleware } from '../_lib/authMiddleware.js'; // .js added
import { adminDb } from '../_lib/firebaseAdmin.js'; // .js added
import crypto from 'crypto';

async function handler(req, res) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const { uid } = req.user; // Get student's UID from our auth middleware

  const shasum = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET);
  shasum.update(`${razorpay_order_id}|${razorpay_payment_id}`);
  const digest = shasum.digest('hex');

  if (digest === razorpay_signature) {
    // Signature is valid. Update fee status in Firestore.
    try {
      const userRef = adminDb.collection('users').doc(uid);
      await userRef.update({
        feeStatus: 'Paid',
        paymentId: razorpay_payment_id
      });
      return res.status(200).json({ success: true, message: 'Payment verified and status updated.' });
    } catch (dbError) {
      console.error('Failed to update Firestore:', dbError);
      return res.status(500).json({ message: 'Payment verified, but failed to update status.' });
    }
  } else {
    // Signature is invalid
    return res.status(400).json({ success: false, message: 'Invalid signature.' });
  }
}

// Only authenticated students can verify their own payment
export default authMiddleware(handler, ['student']);