// Central place for settings. Values come from the .env file (or Render's environment variables).
// The fallbacks after || keep everything working on your own computer without any setup.

module.exports = {
  // Same Google Client ID that the Angular navbar uses for "Sign in with Google"
  GOOGLE_CLIENT_ID:
    process.env.GOOGLE_CLIENT_ID ||
    "129421237209-jricn8ed4fgld4glk6k716deq5ebsmpb.apps.googleusercontent.com",

  // Secret used to sign the login token. On the live server set your own long random text.
  JWT_SECRET: process.env.JWT_SECRET || "tedbus-dev-secret-change-me",

  // Comma separated list of emails that become admins (moderators), e.g. you@gmail.com,friend@gmail.com
  adminEmails: () =>
    (process.env.ADMIN_EMAILS || "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
};
