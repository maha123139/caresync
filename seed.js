require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const doctors = [
  { nameAr: 'د. أحمد منصور', nameEn: 'Dr. Ahmed Mansour', specialtyAr: 'استشاري جراحة القلب', specialtyEn: 'Cardiology Consultant', image: 'assets/images/doctor_male1.jpg', experience: 15, rating: 4.9, availableDays: ['Saturday','Monday','Wednesday'], slots: ['09:00','10:00','11:00','14:00','15:00'] },
  { nameAr: 'د. سارة إبراهيم', nameEn: 'Dr. Sarah Ibrahim', specialtyAr: 'أخصائية طب الأطفال', specialtyEn: 'Pediatrics Specialist', image: 'assets/images/doctor_female1.jpg', experience: 10, rating: 4.8, availableDays: ['Sunday','Tuesday','Thursday'], slots: ['10:00','11:00','13:00','16:00'] },
  { nameAr: 'د. عمر خالد', nameEn: 'Dr. Omar Khalid', specialtyAr: 'استشاري طب الباطنة', specialtyEn: 'Internal Medicine Consultant', image: 'assets/images/doctor_male2.jpg', experience: 12, rating: 4.7, availableDays: ['Saturday','Sunday','Tuesday'], slots: ['08:00','09:00','12:00','15:00','17:00'] },
  { nameAr: 'د. ليلى حسن', nameEn: 'Dr. Laila Hassan', specialtyAr: 'أخصائية الجلدية', specialtyEn: 'Dermatology Specialist', image: 'assets/images/doctor_female2.jpg', experience: 8, rating: 4.9, availableDays: ['Monday','Wednesday','Thursday'], slots: ['10:00','11:00','14:00','16:00'] },
  { nameAr: 'د. محمود ياسين', nameEn: 'Dr. Mahmoud Yassin', specialtyAr: 'جراحة العظام', specialtyEn: 'Orthopedic Surgery', image: 'assets/images/doctor_male3.jpg', experience: 20, rating: 4.8, availableDays: ['Saturday','Monday','Thursday'], slots: ['09:00','11:00','13:00','15:00'] },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB Atlas');

  // Seed doctors
  await Doctor.deleteMany({});
  await Doctor.insertMany(doctors);
  console.log('✅ Doctors seeded:', doctors.length);

  // Seed admin user
  const exists = await User.findOne({ email: 'admin@caresync.com' });
  if (!exists) {
    const admin = new User({ name: 'Admin', email: 'admin@caresync.com', password: 'admin123', role: 'admin' });
    await admin.save();
    console.log('✅ Admin user created: admin@caresync.com / admin123');
  } else {
    console.log('ℹ️ Admin already exists');
  }

  await mongoose.disconnect();
  console.log('🎉 Seed complete!');
}

seed().catch(err => { console.error('❌ Seed error:', err); process.exit(1); });
