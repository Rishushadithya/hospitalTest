import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

const sampleUsers = [
  {
    name: 'MLT User',
    email: 'mlt@lab.com',
    password: 'mlt123456',
    role: 'mlt',
    employeeId: 'MLT001'
  },
  {
    name: 'Dr. John Smith',
    email: 'doctor@lab.com',
    password: 'doctor123',
    role: 'doctor',
    employeeId: 'DOC001'
  },
  {
    name: 'Dr. Sarah Consultant',
    email: 'consultant@lab.com',
    password: 'consultant123',
    role: 'consultant',
    employeeId: 'CON001'
  }
];

async function seedUsers() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing users (optional - comment out if you want to keep existing users)
    // await User.deleteMany({});
    // console.log('🗑️  Cleared existing users');

    // Create sample users
    for (const userData of sampleUsers) {
      // Check if user already exists
      const existingUser = await User.findOne({ email: userData.email });
      
      if (existingUser) {
        console.log(`⚠️  User ${userData.email} already exists, skipping...`);
      } else {
        const user = new User(userData);
        await user.save();
        console.log(`✅ Created user: ${userData.email} (${userData.role})`);
      }
    }

    console.log('\n📋 Sample Login Credentials:');
    console.log('================================');
    sampleUsers.forEach(user => {
      console.log(`\nRole: ${user.role.toUpperCase()}`);
      console.log(`Email: ${user.email}`);
      console.log(`Password: ${user.password}`);
      console.log(`Employee ID: ${user.employeeId}`);
    });
    console.log('\n================================\n');

    console.log('✅ Seeding completed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding users:', error);
    process.exit(1);
  }
}

seedUsers();

