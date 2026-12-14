const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Otp = require('../models/Otp');
const { sendOtpEmail, sendBookingEmail } = require('../utils/email');

const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString(); // Generate a 6-digit OTP
}

exports.sendBookingOtp = async (req, res) => {
    try {
        const otp = generateOtp();
        await Otp.findOneAndDelete({ email: req.user.email, action: 'event_booking' }); // Delete any existing OTP for this email and action
        await Otp.create({ email: req.user.email, otp, action: 'event_booking' });
        await sendOtpEmail(req.user.email, otp, 'event_booking');
        res.status(200).json({ message: 'OTP sent to your email' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to send OTP email' });
    }
}

exports.bookEvent = async (req, res) => {
    try {
        const { eventId, otp } = req.body;

        // Validate OTP
        const otpRecord = await Otp.findOne({ email: req.user.email, action: 'event_booking' });
        res.send({
            otpRecord
        })
        if (!otpRecord || Number(otpRecord.otp) !== Number(otp)) {
            return res.status(400).json({ message: 'Invalid or expired OTP' });
        }

        // Check if the event exists
        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }

        if (event.availableSeats <= 0) {
            return res.status(400).json({ message: 'No available seats for this event' });
        }
        
        const existingBooking = await Booking.findOne({ user: req.user._id, event: eventId });
        if (existingBooking) {
            return res.status(400).json({ message: 'You have already booked this event' });
        }

        // Create a new booking
        const booking = await Booking.create({
            userId: req.user._id,
            eventId,
            amount: event.price
        });

        await Otp.deleteMany({ email: req.user.email, action: 'event_booking' });
        res.status(201).json({ message: 'Booking created successfully', booking });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.confirmBooking = async (req, res) => {
    const paymentStatus = req.body.paymentStatus; // Assuming payment status is sent in the request body
    if (!['paid', 'not_paid'].includes(paymentStatus)) {
        return res.status(400).json({ message: 'Invalid payment status' });
    }

    try {
        const booking = await Booking.findById(req.params.id).populate('userId').populate('eventId');
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        if (booking.status === 'confirmed') {
            return res.status(400).json({ message: 'Booking is already confirmed' });
        }

        const event = await Event.findById(booking.eventId);
        if (event.availableSeats <= 0) {
            return res.status(400).json({ message: 'No available seats for this event' });
        }

        // Update booking status and payment status
        booking.status = 'confirmed';
        if (paymentStatus) {
            booking.paymentStatus = paymentStatus;
        }
        await booking.save();
        event.availableSeats -= 1;
        await event.save();
        
        // Send booking confirmation email
       
        await sendBookingEmail(booking.userId.email,{
            name: booking.userId.name,
            eventName: booking.eventId.title,
            bookingId: booking._id,
            eventDate: booking.eventId.date,
            venue: booking.eventId.location,
            tickets: 1, // Assuming 1 ticket per booking for simplicity
            totalAmount: booking.amount     
        });
        res.status(200).json({ message: 'Booking confirmed successfully', booking });
    }   catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.getUserBookings = async (req, res) => {
    try {
        if (req.user.role === 'admin') {
            const bookings = await Booking.find().populate('userId').populate('eventId');
            return res.status(200).json(bookings);
        }
        const bookings = await Booking.find({ userId: req.user._id }).populate('eventId');
        res.status(200).json(bookings);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

exports.cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        if (booking.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'You are not authorized to cancel this booking' });
        }
        
        if (booking.status === 'confirmed') {
            const event = await Event.findById(booking.eventId);
            event.availableSeats += 1;
            await event.save();
        }
        
        await booking.deleteOne(booking._id);
        res.status(200).json({ message: 'Booking cancelled successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
