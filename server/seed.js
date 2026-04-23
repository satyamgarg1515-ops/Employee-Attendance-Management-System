const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');

dotenv.config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected for seeding...');

    // Clear existing users (optional - comment out if you want to keep existing)
    await User.deleteMany({});
    console.log('Cleared existing users');

    // Create demo users
    const users = await User.create([
      {
        name: 'Ayush Dubey',
        email: 'admin@attendx.com',
        password: 'admin123',
        role: 'admin',
        department: 'Management',
        position: 'System Administrator',
        phone: '+91 9876543210'
      },
      {
        name: 'John Smith',
        email: 'john@attendx.com',
        password: 'emp123',
        role: 'employee',
        department: 'Engineering',
        position: 'Senior Developer',
        phone: '+91 9123456780'
      },
      {
        name: 'Sarah Johnson',
        email: 'sarah@attendx.com',
        password: 'emp123',
        role: 'employee',
        department: 'Design',
        position: 'UI/UX Designer',
        phone: '+91 9234567890'
      },
      {
        name: 'Mike Wilson',
        email: 'mike@attendx.com',
        password: 'emp123',
        role: 'employee',
        department: 'Engineering',
        position: 'Backend Developer',
        phone: '+91 9345678901'
      },
      {
        name: 'Emily Davis',
        email: 'emily@attendx.com',
        password: 'emp123',
        role: 'employee',
        department: 'Marketing',
        position: 'Marketing Manager',
        phone: '+91 9456789012'
      },
      {
        name: 'David Brown',
        email: 'david@attendx.com',
        password: 'emp123',
        role: 'employee',
        department: 'Engineering',
        position: 'Frontend Developer',
        phone: '+91 9567890123'
      },
      {
        name: 'Lisa Anderson',
        email: 'lisa@attendx.com',
        password: 'emp123',
        role: 'employee',
        department: 'Human Resources',
        position: 'HR Specialist',
        phone: '+91 9678901234'
      },
      {
        name: 'Robert Taylor',
        email: 'robert@attendx.com',
        password: 'emp123',
        role: 'employee',
        department: 'Finance',
        position: 'Financial Analyst',
        phone: '+91 9789012345'
      },
      {
        name: 'Jennifer Martinez',
        email: 'jennifer@attendx.com',
        password: 'emp123',
        role: 'employee',
        department: 'Design',
        position: 'Graphic Designer',
        phone: '+91 9890123456'
      },
      {
        name: 'Chris Lee',
        email: 'chris@attendx.com',
        password: 'emp123',
        role: 'employee',
        department: 'Engineering',
        position: 'DevOps Engineer',
        phone: '+91 8901234567'
      }
    ]);

    console.log(`Created ${users.length} demo users:`);
    users.forEach(u => {
      console.log(`  → ${u.name} | ${u.email} | ${u.role} | ${u.department}`);
    });

    // Generate some demo attendance data for the past 7 days
    const Attendance = require('./models/Attendance');

    const statusOptions = ['present', 'present', 'present', 'present', 'late', 'late', 'half-day', 'leave'];
    const checkInTimes = ['09:00', '09:05', '09:15', '09:25', '09:45', '10:00', '10:30', '10:45', '11:00'];
    const lateCheckInTimes = ['10:35', '10:45', '11:00', '11:15', '11:30'];
    const checkOutTimes = ['17:30', '17:45', '18:00', '18:15', '18:30', '19:00'];
    const halfDayCheckOutTimes = ['12:30', '13:00', '13:30'];

    const attendanceRecords = [];

    for (const empUser of users.filter(u => u.role === 'employee')) {
      for (let i = 7; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];

        // Skip weekends
        if (date.getDay() === 0 || date.getDay() === 6) continue;

        // 15% chance of leave
        if (Math.random() < 0.15) {
          attendanceRecords.push({
            user: empUser._id,
            date: dateStr,
            checkIn: null,
            checkOut: null,
            status: 'leave',
            totalHours: '0h 0m',
            notes: 'Approved leave'
          });
          continue;
        }

        const status = statusOptions[Math.floor(Math.random() * statusOptions.length)];
        let checkIn, checkOut, totalHours;

        if (status === 'present') {
          checkIn = checkInTimes[Math.floor(Math.random() * checkInTimes.length)];
          checkOut = checkOutTimes[Math.floor(Math.random() * checkOutTimes.length)];
        } else if (status === 'late') {
          checkIn = lateCheckInTimes[Math.floor(Math.random() * lateCheckInTimes.length)];
          checkOut = checkOutTimes[Math.floor(Math.random() * checkOutTimes.length)];
        } else if (status === 'half-day') {
          checkIn = checkInTimes[Math.floor(Math.random() * checkInTimes.length)];
          checkOut = halfDayCheckOutTimes[Math.floor(Math.random() * halfDayCheckOutTimes.length)];
        }

        // Calculate hours
        if (checkIn && checkOut) {
          const [inH, inM] = checkIn.split(':').map(Number);
          const [outH, outM] = checkOut.split(':').map(Number);
          let diff = (outH * 60 + outM) - (inH * 60 + inM);
          if (diff < 0) diff += 24 * 60;
          const hours = Math.floor(diff / 60);
          const minutes = diff % 60;
          totalHours = `${hours}h ${minutes}m`;
        } else {
          totalHours = '0h 0m';
        }

        attendanceRecords.push({
          user: empUser._id,
          date: dateStr,
          checkIn: checkIn || null,
          checkOut: checkOut || null,
          status,
          totalHours,
          notes: '',
          location: 'Office'
        });
      }
    }

    // Clear existing and insert new attendance
    await Attendance.deleteMany({});
    await Attendance.insertMany(attendanceRecords);
    console.log(`Created ${attendanceRecords.length} demo attendance records`);

    console.log('\nSeed completed successfully!');
    console.log('\nDemo Login Credentials:');
    console.log('  Admin:  admin@attendx.com / admin123');
    console.log('  Employee: john@attendx.com / emp123');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedData();