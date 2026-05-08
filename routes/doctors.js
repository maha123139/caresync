const Doctor = require('../models/Doctor');
const { requireAuth } = require('../middleware/auth');

async function doctorsRouter(req, res, pathname, method) {
  const parts = pathname.split('/').filter(Boolean);
  const id = parts[2];

  // GET /api/doctors or GET /api/doctors/:id
  if (method === 'GET') {
    if (id) {
      const doc = await Doctor.findById(id);
      if (!doc) return res.sendError('Doctor not found', 404);
      return res.sendJSON({ success: true, data: doc });
    }
    const { specialty } = req.query;
    let query = {};
    if (specialty) {
      query = {
        $or: [
          { specialtyEn: { $regex: specialty, $options: 'i' } },
          { specialtyAr: { $regex: specialty, $options: 'i' } }
        ]
      };
    }
    const docs = await Doctor.find(query);
    return res.sendJSON({ success: true, count: docs.length, data: docs });
  }

  // POST /api/doctors  (admin only)
  if (method === 'POST' && !id) {
    const user = await requireAuth(req, res);
    if (!user) return;
    if (user.role !== 'admin') return res.sendError('Forbidden - Admin only', 403);

    const { nameAr, nameEn, specialtyAr, specialtyEn, image, experience, rating, availableDays, slots } = req.body;
    if (!nameAr || !nameEn || !specialtyAr || !specialtyEn) {
      return res.sendError('nameAr, nameEn, specialtyAr, specialtyEn are required.');
    }

    const doc = new Doctor({ nameAr, nameEn, specialtyAr, specialtyEn, image, experience, rating, availableDays, slots });
    await doc.save();
    console.log(`[DOCTORS] Added: ${doc.nameEn}`);
    return res.sendJSON({ success: true, message: 'Doctor added.', data: doc }, 201);
  }

  // PUT /api/doctors/:id  (admin only)
  if (method === 'PUT' && id) {
    const user = await requireAuth(req, res);
    if (!user) return;
    if (user.role !== 'admin') return res.sendError('Forbidden - Admin only', 403);

    const doc = await Doctor.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
    if (!doc) return res.sendError('Doctor not found', 404);
    return res.sendJSON({ success: true, message: 'Doctor updated.', data: doc });
  }

  // DELETE /api/doctors/:id  (admin only)
  if (method === 'DELETE' && id) {
    const user = await requireAuth(req, res);
    if (!user) return;
    if (user.role !== 'admin') return res.sendError('Forbidden - Admin only', 403);

    const doc = await Doctor.findByIdAndDelete(id);
    if (!doc) return res.sendError('Doctor not found', 404);
    return res.sendJSON({ success: true, message: 'Doctor deleted.' });
  }

  res.sendError('Method not allowed', 405);
}

module.exports = doctorsRouter;
