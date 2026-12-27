// One-time clean-up: store every user's email trimmed and in lower case.
//
// Why: logins and signups now look emails up in lower case. An account saved earlier as
// "Pranav@Mail.com" would no longer be found, so it could not log in until it is fixed here.
//
// SAFE BY DEFAULT: running it only REPORTS what it would change.
//   node scripts/normalizeEmails.js            (dry run: changes nothing)
//   node scripts/normalizeEmails.js --apply    (writes the changes)
//
// If two accounts would end up with the same email (e.g. "A@x.com" and "a@x.com"), it does NOT
// guess which one to keep: it lists them and leaves both alone, for you to resolve by hand.

import "dotenv/config";
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";

// Pure function (no database): given [{ _id, email }], decide what to do.
export const planEmailChanges = (users) => {
    const groups = new Map();
    for (const user of users) {
        const normalized = String(user.email ?? "").trim().toLowerCase();
        if (!groups.has(normalized)) groups.set(normalized, []);
        groups.get(normalized).push(user);
    }

    const changes = [];     // safe to rewrite
    const conflicts = [];   // two or more accounts collapse into one address
    for (const [normalized, members] of groups) {
        if (members.length > 1) {
            conflicts.push({ normalized, members });
        } else if (members[0].email !== normalized) {
            changes.push({ _id: members[0]._id, from: members[0].email, to: normalized });
        }
    }
    return { changes, conflicts, total: users.length };
};

const main = async () => {
    const apply = process.argv.includes("--apply");
    if (!process.env.MONGODB_URL) {
        console.error("MONGODB_URL is missing from your .env file.");
        process.exit(1);
    }
    await mongoose.connect(process.env.MONGODB_URL, { serverSelectionTimeoutMS: 10000 });

    // Read the raw collection so that no schema setter touches what we are inspecting.
    const users = await mongoose.connection.collection("users").find({}, { projection: { email: 1 } }).toArray();
    const { changes, conflicts, total } = planEmailChanges(users);

    console.log(`Checked ${total} users: ${changes.length} to change, ${conflicts.length} conflict(s).`);
    changes.forEach((c) => console.log(`  ${apply ? "changing" : "would change"}: ${c.from}  ->  ${c.to}`));
    conflicts.forEach((c) => {
        console.log(`  CONFLICT for ${c.normalized}: ${c.members.length} accounts (left untouched)`);
        c.members.forEach((m) => console.log(`      _id ${m._id}   stored as "${m.email}"`));
    });

    if (apply) {
        for (const c of changes) {
            await mongoose.connection.collection("users").updateOne({ _id: c._id }, { $set: { email: c.to } });
        }
        console.log(`Done. ${changes.length} email(s) updated.`);
    } else if (changes.length > 0) {
        console.log("Dry run only. Run again with --apply to write these changes.");
    }

    await mongoose.disconnect();
    process.exit(conflicts.length > 0 ? 2 : 0);
};

// Only run when started from the command line (so the tests can import planEmailChanges).
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((error) => {
        console.error("Failed:", error.message);
        process.exit(1);
    });
}
