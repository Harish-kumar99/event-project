const express = require('express');
const router = express.Router();
const { authMiddleware, adminMiddleware } = require('../middlewares/auth');
const { bookEvent, sendBookingOtp, getUserBookings, confirmBooking, cancelBooking } = require('../controllers/bookingController');


router.post('/',authMiddleware, bookEvent);
router.post('/send-otp', authMiddleware, sendBookingOtp);
router.get('/my-bookings', authMiddleware, getUserBookings);
router.put('/:id/confirm', authMiddleware, adminMiddleware, confirmBooking);
router.delete('/:id', authMiddleware, cancelBooking);


module.exports = router;