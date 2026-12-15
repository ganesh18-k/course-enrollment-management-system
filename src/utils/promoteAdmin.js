import 'dotenv/config';
import db from '../db.js';
const emailArg = process.argv.indexOf('--email');
const email = emailArg >= 0 ? process.argv[emailArg+1] : null;
if (!email) { console.error('Usage: npm run promote-admin -- --email user@example.com'); process.exit(1); }
const result = db.prepare("UPDATE users SET role='ADMIN' WHERE email=? COLLATE NOCASE").run(email);
if (!result.changes) { console.error('No matching user. Register first.'); process.exit(1); }
console.log(`Promoted ${email} to ADMIN.`);
