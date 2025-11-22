import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Report from './models/Report.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

async function deleteAllReports() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Delete all reports
    const result = await Report.deleteMany({});
    console.log(`\n🗑️  Deleted ${result.deletedCount} reports from the database`);
    console.log('✅ All reports have been removed!\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error deleting reports:', error);
    process.exit(1);
  }
}

deleteAllReports();

