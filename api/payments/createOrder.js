import { authMiddleware } from '../_lib/authMiddleware.js'; // .js added
import Razorpay from 'razorpay';

// This needs to run AFTER env vars are loaded
const razorpay = new Razorpay({
  key_id: process.env.VITE_RAZORPAY_KEY_ID, // Public key
  key_secret: process.env.RAZORPAY_KEY_SECRET, // Secret key
});

async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const { amount } = req.body; // Amount in paise

  const options = {
    amount: amount,
    currency: 'INR',
    receipt: `receipt_order_${new Date().getTime()}`,
  };

  try {
    const order = await razorpay.orders.create(options);
    return res.status(200).json(order);
  } catch (error) {
    console.error('Razorpay order creation error:', error);
    return res.status(500).json({ message: 'Failed to create order' });
  }
}

// Only authenticated students can create orders
export default authMiddleware(handler, ['student']);