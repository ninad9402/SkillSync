const { MongoClient } = require('mongodb');

// Connection URIs
const LOCAL_URI = 'mongodb://localhost:27017/';
const ATLAS_URI = 'mongodb+srv://ninad:Ninu9402@cluster0.w2qd0e9.mongodb.net/?appName=Cluster0';
const DB_NAME = 'skill-barter';

async function migrateData() {
    const localClient = new MongoClient(LOCAL_URI);
    const atlasClient = new MongoClient(ATLAS_URI);

    try {
        console.log('Connecting to Local MongoDB...');
        await localClient.connect();
        const localDb = localClient.db(DB_NAME);

        console.log('Connecting to Atlas MongoDB...');
        await atlasClient.connect();
        const atlasDb = atlasClient.db(DB_NAME);

        // List of collections to migrate
        const collections = ['users', 'lectures', 'reviews', 'barterrequests', 'discussions', 'messages', 'payments'];

        for (const collectionName of collections) {
            console.log(`\nMigrating collection: ${collectionName}`);
            const localCollection = localDb.collection(collectionName);
            const atlasCollection = atlasDb.collection(collectionName);

            // Fetch all documents from local
            const documents = await localCollection.find({}).toArray();
            console.log(`Found ${documents.length} documents in local ${collectionName}`);

            if (documents.length > 0) {
                // Clear the remote collection to avoid duplicate key or ID conflicts
                await atlasCollection.deleteMany({});
                console.log(`Cleared remote ${collectionName}`);

                const result = await atlasCollection.insertMany(documents);
                console.log(`Migrated ${collectionName}: ${result.insertedCount} inserted.`);
            } else {
                console.log(`Skipping ${collectionName} (empty)`);
            }
        }

        console.log('\nMigration completed successfully!');

    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        await localClient.close();
        await atlasClient.close();
    }
}

migrateData();
