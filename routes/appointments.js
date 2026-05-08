const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const { requireAuth } = require('../middleware/auth');

async function appointmentsRouter(req, res, pathname, method) {
  const parts = pathname.split('/').filter(Boolean);
  const id = parts[2];

  // POST /api/appointments  - book
  if (method === 'POST' && !id) {
    const user = await requireAuth(req, res);
    if (!user) return;

    const { name, email, phone, doctor, date, message } = req.body;
    const errors = [];
    if (!name  || name.trim().length < 2)  errors.push('Full name is required.');
    if (!email || !email.includes('@'))     errors.push('Valid email is required.');
    if (!phone || phone.trim().length < 7)  errors.push('Phone number is required.');
    if (!doctor)                            errors.push('Please select a doctor.');
    if (!date)                              errors.push('Preferred date is required.');
    if (errors.length) return res.sendError(errors.join(' '));

    const doc = await Doctor.findById(doctor);
    if (!doc) return res.sendError('Doctor not found.', 404);

    // Check duplicate
    const duplicate = await Appointment.findOne({ user: user._id, doctor: doc._id, date });
    if (duplicate) return res.sendError('You already have an appointment with this doctor on this date.');

    const appt = new Appointment({
      user: user._id,
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      doctor: doc._id,
      doctorName: doc.nameAr,
      specialty: doc.specialtyEn,
      date,
      message: message || '',
    });
    await appt.save();
    console.log(`[APPOINTMENT] Booked: ${appt._id} — ${appt.name} with ${appt.doctorName}`);

    return res.sendJSON({
      success: true,
      message: 'Appointment booked successfully.',
      data: { id: appt._id, doctorName: appt.doctorName, date: appt.date, status: appt.status },
    }, 201);
  }

  // GET /api/appointments  - list (mine or all if admin)
  if (method === 'GET' && !id) {
    const user = await requireAuth(req, res);
    if (!user) return;

    let query = {};
    if (user.role !== 'admin') query.user = user._id;

    const { status, doctorId } = req.query;
    if (status) query.status = status;
    if (doctorId) query.doctor = doctorId;

    const appts = await Appointment.find(query).sort({ createdAt: -1 }).populate('doctor', 'nameAr specialtyEn image');
    return res.sendJSON({ success: true, count: appts.length, data: appts });
  }

  // GET /api/appointments/:id
  if (method === 'GET' && id) {
    const user = await requireAuth(req, res);
    if (!user) return;
    const appt = await Appointment.findById(id).populate('doctor', 'nameAr specialtyEn image');
    if (!appt) return res.sendError('Appointment not found', 404);
    if (user.role !== 'admin' && appt.user.toString() !== user._id.toString()) return res.sendError('Forbidden', 403);
    return res.sendJSON({ success: true, data: appt });
  }

  // PUT /api/appointments/:id  - update status or details
  if (method === 'PUT' && id) {
    const user = await requireAuth(req, res);
    if (!user) return;

    const appt = await Appointment.findById(id);
    if (!appt) return res.sendError('Appointment not found', 404);
    if (user.role !== 'admin' && appt.user.toString() !== user._id.toString()) return res.sendError('Forbidden', 403);

    const validStatuses = ['pending', 'confirmed', 'cancelled'];
    const { status, phone, date, message } = req.body;

    if (status && !validStatuses.includes(status)) return res.sendError('Invalid status.');
    if (status) appt.status = status;
    if (phone)  appt.phone = phone;
    if (date)   appt.date = date;
    if (message !== undefined) appt.message = message;

    await appt.save();
    return res.sendJSON({ success: true, message: 'Appointment updated.', data: appt });
  }

  // DELETE /api/appointments/:id
  if (method === 'DELETE' && id) {
    const user = await requireAuth(req, res);
    if (!user) return;

    const appt = await Appointment.findById(id);
    if (!appt) return res.sendError('Appointment not found', 404);
    if (user.role !== 'admin' && appt.user.toString() !== user._id.toString()) return res.sendError('Forbidden', 403);

    await Appointment.findByIdAndDelete(id);
    return res.sendJSON({ success: true, message: 'Appointment deleted.' });
  }

  res.sendError('Method not allowed', 405);
}

module.exports = appointmentsRouter;
