# Secure User Authentication System

## How to run
1. Install Node.js (LTS).
2. Open this folder in VS Code.
3. In `.env`, replace `PASTE_YOUR_CONNECTION_STRING_HERE` with your MongoDB Atlas connection string.
4. In the terminal: `npm install`
5. Then: `npm start`
6. Open http://localhost:3000

## Demo steps
1. Register. The OTP appears in the VS Code terminal.
2. Enter the OTP, then log in and view the dashboard.
3. Make yourself admin: open a second terminal, run `node make-admin.js your@email.com`, refresh the dashboard.
4. Log out, then try "Forgot password".

## Real email OTP (optional)
In `.env` set `SMTP_USER` to your Gmail address and `SMTP_PASS` to a Google App Password.

## Security features
| Feature | Where |
|---|---|
| Password hashing (bcrypt) | routes/auth.js |
| JWT in an HttpOnly, SameSite cookie | routes/auth.js |
| OTP: hashed, 10-minute expiry, 5 attempts, single use | utils/otp.js, routes/auth.js |
| Session management (logout and password reset revoke sessions) | models/Session.js, middleware/auth.js |
| Role-based authorization | middleware/auth.js, routes/user.js |
| Rate limiting, input validation, security headers | routes/auth.js, server.js |

## Viva questions
- **Why hash passwords?** A leaked database does not directly reveal them.
- **What is a JWT?** A signed token; the server detects any change to it.
- **Why also store sessions?** So a login can be cancelled before the token expires.
- **Authentication vs authorization?** Who you are vs what you may do.
- **How is NoSQL injection stopped?** Inputs must be strings, so query objects are rejected.
- **How are XSS and CSRF reduced?** `textContent`, CSP and HttpOnly cookies; SameSite cookies.

## Common errors
- `bad auth`: wrong database username or password in `.env`.
- `Could not connect` / timeout: add your current IP in Atlas Network Access.
- `querySrv ECONNREFUSED`: change your DNS to 8.8.8.8 or try a mobile hotspot.
