import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Report from './models/Report.js';
import User from './models/User.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

const sampleReports = [
  // Reports with only Basic Details filled
  {
    labReference: '001/DK/25',
    specimenTakenDate: new Date('2025-01-15'),
    patientName: 'John Doe',
    age: 45,
    sex: 'male',
    bht: '12345/25',
    ward: 'Ward 5',
    specimenReceivedDate: new Date('2025-01-15'),
    referringConsultant: 'Dr. Smith',
    specimenType: 'Skin Biopsy',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '002/DK/25',
    specimenTakenDate: new Date('2025-01-16'),
    patientName: 'Jane Smith',
    age: 32,
    sex: 'female',
    bht: '12346/25',
    ward: 'Ward 3',
    specimenReceivedDate: new Date('2025-01-16'),
    referringConsultant: 'Dr. Johnson',
    specimenType: 'Lymph Node',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '003/DK/25',
    specimenTakenDate: new Date('2025-01-10'),
    patientName: 'Robert Wilson',
    age: 58,
    sex: 'male',
    bht: '12347/25',
    ward: 'Ward 8',
    specimenReceivedDate: new Date('2025-01-10'),
    referringConsultant: 'Dr. Brown',
    specimenType: 'Endometrial Tissue',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '004/DK/25',
    specimenTakenDate: new Date('2025-01-12'),
    patientName: 'Mary Johnson',
    age: 28,
    sex: 'female',
    bht: '12348/25',
    ward: 'Ward 2',
    specimenReceivedDate: new Date('2025-01-12'),
    referringConsultant: 'Dr. Davis',
    specimenType: 'Breast Tissue',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '005/DK/25',
    specimenTakenDate: new Date('2025-01-14'),
    patientName: 'David Lee',
    age: 65,
    sex: 'male',
    bht: '12349/25',
    ward: 'Ward 7',
    specimenReceivedDate: new Date('2025-01-14'),
    referringConsultant: 'Dr. Miller',
    specimenType: 'Liver Biopsy',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '006/DK/25',
    specimenTakenDate: new Date('2025-01-08'),
    patientName: 'Sarah Williams',
    age: 42,
    sex: 'female',
    bht: '12350/25',
    ward: 'Ward 4',
    specimenReceivedDate: new Date('2025-01-08'),
    referringConsultant: 'Dr. Wilson',
    specimenType: 'Thyroid Tissue',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '007/DK/25',
    specimenTakenDate: new Date('2025-01-09'),
    patientName: 'Michael Brown',
    age: 55,
    sex: 'male',
    bht: '12351/25',
    ward: 'Ward 6',
    specimenReceivedDate: new Date('2025-01-09'),
    referringConsultant: 'Dr. Taylor',
    specimenType: 'Prostate Tissue',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '008/DK/25',
    specimenTakenDate: new Date('2025-01-05'),
    patientName: 'Emily Davis',
    age: 38,
    sex: 'female',
    bht: '12352/25',
    ward: 'Ward 1',
    specimenReceivedDate: new Date('2025-01-05'),
    referringConsultant: 'Dr. Anderson',
    specimenType: 'Cervical Biopsy',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '009/DK/25',
    specimenTakenDate: new Date('2025-01-06'),
    patientName: 'James Martinez',
    age: 50,
    sex: 'male',
    bht: '12353/25',
    ward: 'Ward 9',
    specimenReceivedDate: new Date('2025-01-06'),
    referringConsultant: 'Dr. Thomas',
    specimenType: 'Colon Biopsy',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '010/DK/25',
    specimenTakenDate: new Date('2025-01-03'),
    patientName: 'Lisa Anderson',
    age: 35,
    sex: 'female',
    bht: '12354/25',
    ward: 'Ward 2',
    specimenReceivedDate: new Date('2025-01-03'),
    referringConsultant: 'Dr. White',
    specimenType: 'Endometrial Tissue',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '011/DK/25',
    specimenTakenDate: new Date('2025-01-04'),
    patientName: 'Thomas Garcia',
    age: 48,
    sex: 'male',
    bht: '12355/25',
    ward: 'Ward 5',
    specimenReceivedDate: new Date('2025-01-04'),
    referringConsultant: 'Dr. Harris',
    specimenType: 'Skin Lesion',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '012/DK/25',
    specimenTakenDate: new Date('2025-01-11'),
    patientName: 'Patricia Moore',
    age: 60,
    sex: 'female',
    bht: '12356/25',
    ward: 'Ward 4',
    specimenReceivedDate: new Date('2025-01-11'),
    referringConsultant: 'Dr. Jackson',
    specimenType: 'Breast Tissue',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '013/DK/25',
    specimenTakenDate: new Date('2025-01-13'),
    patientName: 'Richard Taylor',
    age: 52,
    sex: 'male',
    bht: '12357/25',
    ward: 'Ward 6',
    specimenReceivedDate: new Date('2025-01-13'),
    referringConsultant: 'Dr. Martin',
    specimenType: 'Lung Biopsy',
    status: 'registered',
    createdBy: null
  },
  {
    labReference: '014/DK/25',
    specimenTakenDate: new Date('2025-01-17'),
    patientName: 'Jennifer White',
    age: 29,
    sex: 'female',
    bht: '12358/25',
    ward: 'Ward 3',
    specimenReceivedDate: new Date('2025-01-17'),
    referringConsultant: 'Dr. Lewis',
    specimenType: 'Ovarian Tissue',
    status: 'registered',
    createdBy: null
  }
];

async function seedReports() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get or create users for each role
    let mltUser = await User.findOne({ role: 'mlt' });
    let doctorUser = await User.findOne({ role: 'doctor' });
    let consultantUser = await User.findOne({ role: 'consultant' });

    if (!mltUser) {
      console.log('⚠️  No MLT user found. Creating sample MLT user...');
      mltUser = new User({
        name: 'Sample MLT',
        email: 'mlt@lab.com',
        password: 'mlt123456',
        role: 'mlt',
        employeeId: 'MLT001'
      });
      await mltUser.save();
    }

    if (!doctorUser) {
      console.log('⚠️  No Doctor user found. Creating sample Doctor user...');
      doctorUser = new User({
        name: 'Sample Doctor',
        email: 'doctor@lab.com',
        password: 'doctor123',
        role: 'doctor',
        employeeId: 'DOC001'
      });
      await doctorUser.save();
    }

    if (!consultantUser) {
      console.log('⚠️  No Consultant user found. Creating sample Consultant user...');
      consultantUser = new User({
        name: 'Sample Consultant',
        email: 'consultant@lab.com',
        password: 'consultant123',
        role: 'consultant',
        employeeId: 'CON001'
      });
      await consultantUser.save();
    }

    // Clear existing reports
    const deleteResult = await Report.deleteMany({});
    console.log(`🗑️  Cleared ${deleteResult.deletedCount} existing reports`);

    // Create sample reports
    let createdCount = 0;

    for (const reportData of sampleReports) {

      // Assign createdBy - all reports are created by MLT
      if (!reportData.createdBy) {
        reportData.createdBy = mltUser._id;
      }

      const report = new Report(reportData);
      await report.save();
      console.log(`✅ Created report: ${reportData.labReference} (${reportData.status})`);
      createdCount++;
    }

    console.log('\n📊 Summary:');
    console.log('================================');
    console.log(`✅ Created: ${createdCount} reports`);
    console.log('\n📋 Sample Reports Created:');
    console.log(`  - ${createdCount} reports with only Basic Details filled`);
    console.log('  - Status: registered (Only Basic Details)');
    console.log('================================\n');

    console.log('✅ Seeding completed!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding reports:', error);
    process.exit(1);
  }
}

seedReports();

