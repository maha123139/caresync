const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  nameAr:        { type: String, required: true },
  nameEn:        { type: String, required: true },
  specialtyAr:   { type: String, required: true },
  specialtyEn:   { type: String, required: true },
  image:         { type: String, default: 'assets/images/doctor_male1.jpg' },
  experience:    { type: Number, default: 0 },
  rating:        { type: Number, default: 5.0, min: 0, max: 5 },
  availableDays: [{ type: String }],
  slots:         [{ type: String }],
}, { timestamps: true });

module.exports = mongoose.model('Doctor', doctorSchema);
