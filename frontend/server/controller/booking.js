const Booking=require("../models/booking");
const { notify } = require("../services/notificationService");

// What the notification texts need to know about a booking
const bookingInfo = (booking) => ({
    from: booking.departureDetails.city,
    to: booking.arrivalDetails.city,
    date: booking.departureDetails.date,
    time: booking.departureDetails.time,
    seats: booking.seats,
    fare: booking.fare,
    bookingId: String(booking._id),
});

exports.addbooking=async(req,res)=>{
    try {
        const booking =await Booking.create(req.body);
        console.log(booking);
        res.send(booking);
        // Task 2: tell the customer (runs in the background, never blocks or breaks the booking)
        notify(booking.customerId, 'booking_confirmation', bookingInfo(booking))
            .catch((e)=>console.error('booking notification failed:', e.message));
    } catch (error) {
        console.error('error creating booking', error);
        res.status(400).send({ message: error.message });
    }
}

exports.getBooking =async(req,res)=>{
    let {id}=req.params;
    const booking=await Booking.find().lean().exec();
    let filteredBookings=booking.filter((booking)=>booking.customerId.toString()== id);
    res.send(filteredBookings)
}

// Task 2: a customer cancels their own booking
exports.cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id);
        if (!booking) return res.status(404).send({ message: 'Booking not found' });
        if (String(booking.customerId) !== String(req.user._id)) {
            return res.status(403).send({ message: 'This is not your booking' });
        }
        if (booking.status === 'cancelled') {
            return res.status(400).send({ message: 'This booking is already cancelled' });
        }
        booking.status = 'cancelled';
        await booking.save();
        res.send(booking);
        notify(booking.customerId, 'cancellation', bookingInfo(booking))
            .catch((e)=>console.error('cancel notification failed:', e.message));
    } catch (error) {
        console.error('error cancelling booking', error);
        res.status(500).send({ message: 'Could not cancel the booking' });
    }
}
