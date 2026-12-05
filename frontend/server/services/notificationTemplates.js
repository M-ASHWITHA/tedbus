// The words of every notification, in every language.
// To add a language: copy one block below, change the key (e.g. "ml") and translate the sentences.
// Words in {curly brackets} are filled in automatically.
// If a language or a type is missing, English is used (the "fallback").

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
  { code: 'te', label: 'తెలుగు (Telugu)' },
  { code: 'ta', label: 'தமிழ் (Tamil)' },
];

const TEXT = {
  en: {
    reason: 'Reason',
    booking_confirmation: {
      title: 'Booking confirmed ✅',
      message: 'Your booking from {from} to {to} on {date} at {time} is confirmed. Seats: {seats}. Total fare: ₹{fare}.',
    },
    cancellation: {
      title: 'Booking cancelled',
      message: 'Your booking from {from} to {to} on {date} at {time} has been cancelled.',
    },
    schedule_change: {
      title: 'Schedule changed ⚠️',
      message: 'Your bus from {from} to {to} on {date} now departs at {newTime} instead of {oldTime}.{reason}',
    },
    journey_reminder: {
      title: 'Journey reminder ⏰',
      message: 'Your bus from {from} to {to} departs on {date} at {time}. Seats: {seats}. Have a safe trip!',
    },
    promotional: {
      title: 'Special offer 🎉',
      message: '{offer}',
    },
  },

  hi: {
    reason: 'कारण',
    booking_confirmation: {
      title: 'बुकिंग की पुष्टि हो गई ✅',
      message: '{from} से {to} की आपकी बुकिंग {date} को {time} बजे के लिए कन्फर्म हो गई है। सीटें: {seats}। कुल किराया: ₹{fare}।',
    },
    cancellation: {
      title: 'बुकिंग रद्द हो गई',
      message: '{date} को {time} बजे {from} से {to} की आपकी बुकिंग रद्द कर दी गई है।',
    },
    schedule_change: {
      title: 'समय में बदलाव ⚠️',
      message: '{date} को {from} से {to} की आपकी बस अब {oldTime} की जगह {newTime} बजे रवाना होगी।{reason}',
    },
    journey_reminder: {
      title: 'यात्रा की याद दिलाना ⏰',
      message: '{from} से {to} की आपकी बस {date} को {time} बजे रवाना होगी। सीटें: {seats}। शुभ यात्रा!',
    },
    promotional: {
      title: 'खास ऑफ़र 🎉',
      message: '{offer}',
    },
  },

  te: {
    reason: 'కారణం',
    booking_confirmation: {
      title: 'బుకింగ్ నిర్ధారించబడింది ✅',
      message: '{from} నుండి {to} కు {date} న {time} గంటలకు మీ బుకింగ్ నిర్ధారించబడింది. సీట్లు: {seats}. మొత్తం ఛార్జీ: ₹{fare}.',
    },
    cancellation: {
      title: 'బుకింగ్ రద్దు చేయబడింది',
      message: '{from} నుండి {to} కు {date} న {time} గంటలకు మీ బుకింగ్ రద్దు చేయబడింది.',
    },
    schedule_change: {
      title: 'షెడ్యూల్ మార్పు ⚠️',
      message: '{date} న {from} నుండి {to} కు మీ బస్సు ఇప్పుడు {oldTime} బదులు {newTime} గంటలకు బయలుదేరుతుంది.{reason}',
    },
    journey_reminder: {
      title: 'ప్రయాణ రిమైండర్ ⏰',
      message: '{from} నుండి {to} కు మీ బస్సు {date} న {time} గంటలకు బయలుదేరుతుంది. సీట్లు: {seats}. శుభ ప్రయాణం!',
    },
    promotional: {
      title: 'ప్రత్యేక ఆఫర్ 🎉',
      message: '{offer}',
    },
  },

  ta: {
    reason: 'காரணம்',
    booking_confirmation: {
      title: 'முன்பதிவு உறுதியானது ✅',
      message: '{from} இலிருந்து {to} க்கு {date} அன்று {time} மணிக்கான உங்கள் முன்பதிவு உறுதி செய்யப்பட்டது. இருக்கைகள்: {seats}. மொத்த கட்டணம்: ₹{fare}.',
    },
    cancellation: {
      title: 'முன்பதிவு ரத்து செய்யப்பட்டது',
      message: '{from} இலிருந்து {to} க்கு {date} அன்று {time} மணிக்கான உங்கள் முன்பதிவு ரத்து செய்யப்பட்டது.',
    },
    schedule_change: {
      title: 'நேர மாற்றம் ⚠️',
      message: '{date} அன்று {from} இலிருந்து {to} செல்லும் உங்கள் பேருந்து இப்போது {oldTime} க்கு பதிலாக {newTime} மணிக்கு புறப்படும்.{reason}',
    },
    journey_reminder: {
      title: 'பயண நினைவூட்டல் ⏰',
      message: '{from} இலிருந்து {to} செல்லும் உங்கள் பேருந்து {date} அன்று {time} மணிக்கு புறப்படும். இருக்கைகள்: {seats}. இனிய பயணம்!',
    },
    promotional: {
      title: 'சிறப்பு சலுகை 🎉',
      message: '{offer}',
    },
  },
};

const TYPES = ['booking_confirmation', 'cancellation', 'schedule_change', 'journey_reminder', 'promotional'];

// 11 -> "11:00"
function formatTime(value) {
  if (value === undefined || value === null || value === '') return '';
  const text = String(value);
  if (text.includes(':')) return text;
  const hour = parseInt(text, 10);
  if (Number.isNaN(hour)) return text;
  return String(hour).padStart(2, '0') + ':00';
}

function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    values[key] !== undefined && values[key] !== null ? String(values[key]) : ''
  );
}

// render('booking_confirmation', 'hi', { from: 'Delhi', ... }) -> { title, message }
function render(type, language, data = {}) {
  const lang = TEXT[language] ? language : 'en';
  const block = (TEXT[lang] && TEXT[lang][type]) || TEXT.en[type];
  if (!block) return { title: 'TedBus', message: String(data.message || '') };

  const values = {
    from: data.from,
    to: data.to,
    date: data.date,
    time: formatTime(data.time),
    oldTime: formatTime(data.oldTime),
    newTime: formatTime(data.newTime),
    seats: Array.isArray(data.seats) ? data.seats.join(', ') : data.seats,
    fare: data.fare,
    offer: data.offer,
    reason: data.reason ? ` ${(TEXT[lang] && TEXT[lang].reason) || TEXT.en.reason}: ${data.reason}` : '',
  };
  return { title: block.title, message: fill(block.message, values).trim() };
}

module.exports = { LANGUAGES, TYPES, render, formatTime };
