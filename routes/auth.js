const User = require('../models/User');
const { generateToken, requireAuth } = require('../middleware/auth');

async function authRouter(req, res, pathname, method) {
  const action = pathname.split('/')[3];

  // POST /api/auth/register
  if (method === 'POST' && action === 'register') {
    const { name, email, password } = req.body;
    const errors = [];
    if (!name || name.trim().length < 2)   errors.push('Name is required.');
    if (!email || !email.includes('@'))     errors.push('Valid email is required.');
    if (!password || password.length < 6)  errors.push('Password must be at least 6 characters.');
    if (errors.length) return res.sendError(errors.join(' '));

    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) return res.sendError('An account with this email already exists.');

    const user = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: 'patient'
    });
    await user.save();

    const token = generateToken(user._id);
    console.log(`[AUTH] New user registered: ${user.email}`);

    return res.sendJSON({
      success: true,
      message: 'Account created successfully.',
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    }, 201);
  }

  // POST /api/auth/login
  if (method === 'POST' && action === 'login') {
    const { email, password } = req.body;
    if (!email || !password) return res.sendError('Email and password are required.');

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.sendError('Invalid email or password.', 401);

    const match = await user.comparePassword(password);
    if (!match) return res.sendError('Invalid email or password.', 401);

    const token = generateToken(user._id);
    console.log(`[AUTH] Login: ${user.email}`);

    return res.sendJSON({
      success: true,
      message: 'Login successful.',
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  }

  // GET /api/auth/profile
  if (method === 'GET' && action === 'profile') {
    const user = await requireAuth(req, res);
    if (!user) return;
    return res.sendJSON({
      success: true,
      data: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  }

  // POST /api/auth/logout
  if (method === 'POST' && action === 'logout') {
    return res.sendJSON({ success: true, message: 'Logged out.' });
  }

  res.sendError('Auth route not found', 404);
}

module.exports = authRouter;