const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/skill-barter';

async function checkUsers() {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('✅ Connected to MongoDB:', MONGO_URI);

        const db = mongoose.connection.db;
        const users = await db.collection('users').find({}).sort({ createdAt: -1 }).toArray();

        console.log(`\n📊 Total Registered Users: ${users.length}\n`);
        console.log('--------------------------------------------------------------------------------------');
        console.log(
            'Name'.padEnd(25) +
            'Email'.padEnd(35) +
            'Provider'.padEnd(14) +
            'Credits'
        );
        console.log('--------------------------------------------------------------------------------------');

        users.forEach((u) => {
            const name = (u.name || 'Unnamed').slice(0, 23).padEnd(25);
            const email = (u.email || 'No email').slice(0, 33).padEnd(35);
            const provider = (u.authProvider || 'local').toUpperCase().padEnd(14);
            const credits = String(u.credits ?? 50);
            console.log(`${name}${email}${provider}${credits}`);
        });

        console.log('--------------------------------------------------------------------------------------\n');
        process.exit(0);
    } catch (err) {
        console.error('Error connecting to DB:', err);
        process.exit(1);
    }
}

checkUsers();
