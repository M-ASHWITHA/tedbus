// Background jobs that run while the server is awake:
//   every 30 seconds : retry notifications whose delivery failed
//   every 5 minutes  : send "journey reminder" for trips leaving within the next 24 hours

const mongoose = require('mongoose');
const Booking = require('../models/booking');
const { notify, processRetries } = require('./notificationService');

const REMINDER_HOURS = 24;
const UTC_OFFSET = process.env.APP_TIMEZONE_OFFSET || '+05:30'; // India. Dates in bookings have no timezone.

const isConnected = () => mongoose.connection.readyState === 1;

// "2026-12-05" + 11  ->  a real Date
function departureMoment(booking) {
  const d = booking.departureDetails || {};
  if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(String(d.date))) return null;
  const [y, m, day] = String(d.date).split('-').map(Number);
  const hour = Number(d.time);
  if (Number.isNaN(hour)) return null;
  const pad = (v) => String(v).padStart(2, '0');
  const moment = new Date(`${y}-${pad(m)}-${pad(day)}T${pad(hour)}:00:00${UTC_OFFSET}`);
  return Number.isNaN(moment.getTime()) ? null : moment;
}

async function sendReminders() {
  const now = Date.now();
  const limit = now + REMINDER_HOURS * 60 * 60 * 1000;
  const bookings = await Booking.find({ status: 'upcoming', reminderSent: { $ne: true } }).limit(200);
  let sent = 0;
  for (const b of bookings) {
    const when = departureMoment(b);
    if (!when) continue;
    const t = when.getTime();
    if (t > now && t <= limit) {
      b.reminderSent = true;           // mark first, so it can never be sent twice
      await b.save();
      await notify(b.customerId, 'journey_reminder', {
        from: b.departureDetails.city, to: b.arrivalDetails.city,
        date: b.departureDetails.date, time: b.departureDetails.time,
        seats: b.seats, bookingId: String(b._id),
      }).catch((e) => console.error('reminder failed:', e.message));
      sent++;
    }
  }
  return sent;
}

async function runAll() {
  if (!isConnected()) return { retried: 0, reminders: 0, note: 'database not connected yet' };
  const retried = await processRetries();
  const reminders = await sendReminders();
  return { retried, reminders };
}

function start() {
  setInterval(() => {
    if (isConnected()) processRetries().catch((e) => console.error('retry job:', e.message));
  }, 30 * 1000).unref();
  setInterval(() => {
    if (isConnected()) sendReminders().catch((e) => console.error('reminder job:', e.message));
  }, 5 * 60 * 1000).unref();
  console.log('Notification jobs started (retries every 30s, reminders every 5 min)');
}

module.exports = { start, runAll, sendReminders, departureMoment };
