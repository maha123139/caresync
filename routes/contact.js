const Contact = require('../models/Contact');
const { requireAuth } = require('../middleware/auth');

async function contactRouter(req, res, pathname, method) {
  const parts = pathname.split('/').filter(Boolean);
  const id = parts[2];

  // POST /api/contact
  if (method === 'POST' && !id) {
    const { name, email, subject, message } = req.body;
    if (!name || !email || !message) return res.sendError('Name, email, and message are required.');
    const msg = new Contact({ name, email, subject, message });
    await msg.save();
    return res.sendJSON({ success: true, message: 'Message sent successfully.' }, 201);
  }

  // GET /api/contact  (admin only)
  if (method === 'GET' && !id) {
    const user = await requireAuth(req, res);
    if (!user) return;
    if (user.role !== 'admin') return res.sendError('Forbidden', 403);
    const msgs = await Contact.find().sort({ createdAt: -1 });
    return res.sendJSON({ success: true, count: msgs.length, data: msgs });
  }

  // DELETE /api/contact/:id  (admin only)
  if (method === 'DELETE' && id) {
    const user = await requireAuth(req, res);
    if (!user) return;
    if (user.role !== 'admin') return res.sendError('Forbidden', 403);
    await Contact.findByIdAndDelete(id);
    return res.sendJSON({ success: true, message: 'Message deleted.' });
  }

  res.sendError('Method not allowed', 405);
}

module.exports = contactRouter;
