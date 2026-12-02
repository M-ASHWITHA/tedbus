// Backend address. On your computer it uses localhost; on the live website it uses your Render URL.
// 👉 After deploying the backend to Render, replace the https://... address below with yours (keep the slash at the end).
export const url: string =
  window.location.hostname === 'localhost'
    ? 'http://localhost:5000/'
    : 'https://tedbus-api-p4db.onrender.com/';

// "Sign in with Google" client id (used by the navbar). Replace it if you create your own.
export const googleClientId: string =
  '1082144506810-nrfngf3g1nj5isufv45v5b957bj5ig7c.apps.googleusercontent.com';

// Photo uploads for community posts (free Cloudinary account). See the guide, step "Cloudinary".
export const cloudinaryCloudName: string = 'qqb6bhce';
export const cloudinaryPreset: string = 'tedbus_present';
