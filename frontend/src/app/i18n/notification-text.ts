// Notification wording per language (same sentences the server uses). Generated from server/services/notificationTemplates.js.
// Used to show stored notifications in the language chosen right now.
export const NOTIF_TEXT: any = {
  "en": {
    "reason": "Reason",
    "booking_confirmation": {
      "title": "Booking confirmed ✅",
      "message": "Your booking from {from} to {to} on {date} at {time} is confirmed. Seats: {seats}. Total fare: ₹{fare}."
    },
    "cancellation": {
      "title": "Booking cancelled",
      "message": "Your booking from {from} to {to} on {date} at {time} has been cancelled."
    },
    "schedule_change": {
      "title": "Schedule changed ⚠️",
      "message": "Your bus from {from} to {to} on {date} now departs at {newTime} instead of {oldTime}.{reason}"
    },
    "journey_reminder": {
      "title": "Journey reminder ⏰",
      "message": "Your bus from {from} to {to} departs on {date} at {time}. Seats: {seats}. Have a safe trip!"
    },
    "promotional": {
      "title": "Special offer 🎉",
      "message": "{offer}"
    }
  },
  "hi": {
    "reason": "कारण",
    "booking_confirmation": {
      "title": "बुकिंग की पुष्टि हो गई ✅",
      "message": "{from} से {to} की आपकी बुकिंग {date} को {time} बजे के लिए कन्फर्म हो गई है। सीटें: {seats}। कुल किराया: ₹{fare}।"
    },
    "cancellation": {
      "title": "बुकिंग रद्द हो गई",
      "message": "{date} को {time} बजे {from} से {to} की आपकी बुकिंग रद्द कर दी गई है।"
    },
    "schedule_change": {
      "title": "समय में बदलाव ⚠️",
      "message": "{date} को {from} से {to} की आपकी बस अब {oldTime} की जगह {newTime} बजे रवाना होगी।{reason}"
    },
    "journey_reminder": {
      "title": "यात्रा की याद दिलाना ⏰",
      "message": "{from} से {to} की आपकी बस {date} को {time} बजे रवाना होगी। सीटें: {seats}। शुभ यात्रा!"
    },
    "promotional": {
      "title": "खास ऑफ़र 🎉",
      "message": "{offer}"
    }
  },
  "te": {
    "reason": "కారణం",
    "booking_confirmation": {
      "title": "బుకింగ్ నిర్ధారించబడింది ✅",
      "message": "{from} నుండి {to} కు {date} న {time} గంటలకు మీ బుకింగ్ నిర్ధారించబడింది. సీట్లు: {seats}. మొత్తం ఛార్జీ: ₹{fare}."
    },
    "cancellation": {
      "title": "బుకింగ్ రద్దు చేయబడింది",
      "message": "{from} నుండి {to} కు {date} న {time} గంటలకు మీ బుకింగ్ రద్దు చేయబడింది."
    },
    "schedule_change": {
      "title": "షెడ్యూల్ మార్పు ⚠️",
      "message": "{date} న {from} నుండి {to} కు మీ బస్సు ఇప్పుడు {oldTime} బదులు {newTime} గంటలకు బయలుదేరుతుంది.{reason}"
    },
    "journey_reminder": {
      "title": "ప్రయాణ రిమైండర్ ⏰",
      "message": "{from} నుండి {to} కు మీ బస్సు {date} న {time} గంటలకు బయలుదేరుతుంది. సీట్లు: {seats}. శుభ ప్రయాణం!"
    },
    "promotional": {
      "title": "ప్రత్యేక ఆఫర్ 🎉",
      "message": "{offer}"
    }
  },
  "ta": {
    "reason": "காரணம்",
    "booking_confirmation": {
      "title": "முன்பதிவு உறுதியானது ✅",
      "message": "{from} இலிருந்து {to} க்கு {date} அன்று {time} மணிக்கான உங்கள் முன்பதிவு உறுதி செய்யப்பட்டது. இருக்கைகள்: {seats}. மொத்த கட்டணம்: ₹{fare}."
    },
    "cancellation": {
      "title": "முன்பதிவு ரத்து செய்யப்பட்டது",
      "message": "{from} இலிருந்து {to} க்கு {date} அன்று {time} மணிக்கான உங்கள் முன்பதிவு ரத்து செய்யப்பட்டது."
    },
    "schedule_change": {
      "title": "நேர மாற்றம் ⚠️",
      "message": "{date} அன்று {from} இலிருந்து {to} செல்லும் உங்கள் பேருந்து இப்போது {oldTime} க்கு பதிலாக {newTime} மணிக்கு புறப்படும்.{reason}"
    },
    "journey_reminder": {
      "title": "பயண நினைவூட்டல் ⏰",
      "message": "{from} இலிருந்து {to} செல்லும் உங்கள் பேருந்து {date} அன்று {time} மணிக்கு புறப்படும். இருக்கைகள்: {seats}. இனிய பயணம்!"
    },
    "promotional": {
      "title": "சிறப்பு சலுகை 🎉",
      "message": "{offer}"
    }
  }
};

function fmtTime(v: any): string {
  if (v === undefined || v === null || v === '') return '';
  const t = String(v);
  if (t.includes(':')) return t;
  const h = parseInt(t, 10);
  return isNaN(h) ? t : String(h).padStart(2, '0') + ':00';
}

/** Returns the title or message of a notification in the given language; falls back to the stored text. */
export function notifText(n: any, part: 'title' | 'message', lang: string): string {
  if (!n) return '';
  const stored = (n && n[part]) || '';
  const d = n.data;
  if (!d || typeof d !== 'object' || !n.type) return stored;
  const block = (NOTIF_TEXT[lang] && NOTIF_TEXT[lang][n.type]) || (NOTIF_TEXT['en'] && NOTIF_TEXT['en'][n.type]);
  if (!block) return stored;
  if (part === 'title') return block.title;
  const reasonWord = (NOTIF_TEXT[lang] && NOTIF_TEXT[lang].reason) || NOTIF_TEXT['en'].reason;
  const v: any = {
    from: d.from, to: d.to, date: d.date,
    time: fmtTime(d.time), oldTime: fmtTime(d.oldTime), newTime: fmtTime(d.newTime),
    seats: Array.isArray(d.seats) ? d.seats.join(', ') : d.seats,
    fare: d.fare, offer: d.offer,
    reason: d.reason ? ' ' + reasonWord + ': ' + d.reason : '',
  };
  if (n.type === 'promotional' && !d.offer) return stored;
  return String(block.message).replace(/\{(\w+)\}/g, (_m: string, k: string) => (v[k] !== undefined && v[k] !== null ? String(v[k]) : '')).trim();
}
