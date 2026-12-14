const Event = require('../models/Event');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');

exports.getAllEvents = async (req, res) => {
    try {
        const search = req.query.search || "";

        const query = search
            ? {
                $or: [
                    { title: { $regex: search, $options: "i" } },
                    { category: { $regex: search, $options: "i" } },
                    { location: { $regex: search, $options: "i" } }
                ]
            }
            : {};

        const events = await Event.find(query);

        res.status(200).json(events);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error fetching events', error });
    }
};

exports.getEventById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID format"
            });
        }
        const event = await Event.findById(req.params.id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.status(200).json(event);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching event', error });
    }
}

exports.getEventStatusById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID format"
            });
        }

        const event = await Event.findById(id);
        if (!event) {
            return res.status(404).json({ message: 'Event not found' });
        }
        const booking = await Booking.findOne({ userId, eventId: id });
        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }
        res.status(200).json({
            status: booking.status
        });

    } catch (error) {
        res.status(500).json({ message: 'Error fetching event', error });
    }
}

exports.createEvent = async (req, res) => {
    try {
        if (!req.user || !req.user._id) {
            return res.status(401).json({ message: 'Unauthorized: User not authenticated' });
        }
        // add available seats as total seats
        req.body.availableSeats = req.body.totalSeats;
        const newEvent = new Event({
            ...req.body,
            createdBy: req.user._id,
        });
        const savedEvent = await newEvent.save();
        
        res.status(201).json({
            status: 'success',
            data: savedEvent
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Error creating event', error });
    }
}

exports.updateEvent = async (req, res) => {
    try {
        const updatedEvent = await Event.findByIdAndUpdate(req.params.id, req.body, { new: true });
        if (!updatedEvent) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.status(200).json(updatedEvent);
    }
    catch (error) {
        res.status(500).json({ message: 'Error updating event', error });
    }
}

exports.deleteEvent = async (req, res) => {
    try {
        const deletedEvent = await Event.findByIdAndDelete(req.params.id);
        if (!deletedEvent) {
            return res.status(404).json({ message: 'Event not found' });
        }
        res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: 'Error deleting event', error });
    }
}