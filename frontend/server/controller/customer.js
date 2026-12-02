const Customer = require('../models/customer');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const { GOOGLE_CLIENT_ID, JWT_SECRET, adminEmails } = require('../config');

const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);

// Called by the Angular navbar right after "Sign in with Google".
// Task 1 addition: if the browser also sends the Google `credential`, we check it with Google,
// remember that this email is verified, and send back a `token` the community pages use.
exports.addnewcustomer = async (req, res) => {
    try {
        let { name, email, googleId, profilepicture, credential } = req.body;

        // 1) Check the Google login proof (if it was sent)
        let googleVerified = false;
        if (credential) {
            try {
                const ticket = await googleClient.verifyIdToken({
                    idToken: credential,
                    audience: GOOGLE_CLIENT_ID,
                });
                const payload = ticket.getPayload();
                // Trust Google's data, not the browser's
                email = payload.email;
                name = name || payload.name;
                googleVerified = payload.email_verified === true;
            } catch (e) {
                // Don't break normal login; the user just won't be able to use community features
                console.error('Google token check failed:', e.message);
            }
        }

        // 2) Find or create the customer (same behaviour as before)
        let customer = await Customer.findOne({ email: email });
        const isNew = !customer;
        if (isNew) {
            customer = new Customer({ name, email, googleId, profilepicture });
        }

        // 3) Community fields
        if (googleVerified) customer.isVerified = true;
        if (adminEmails().includes(String(email).toLowerCase())) customer.role = 'admin';
        await customer.save();

        // 4) Reply with the customer (+ token when Google proof was valid)
        const result = customer.toObject();
        if (googleVerified) {
            result.token = jwt.sign({ id: String(customer._id) }, JWT_SECRET, { expiresIn: '7d' });
        }
        res.status(isNew ? 201 : 200).json(result);
    } catch (error) {
        console.error('error adding customer', error);
        res.status(500).json({ error: "internal server error" });
    }
}
