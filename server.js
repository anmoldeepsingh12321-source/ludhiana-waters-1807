
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// ── Connect to MongoDB ──────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error(err));

// ── Schemas ─────────────────────────────────────────────────────
const UserSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone:    String,
  isAdmin:  { type: Boolean, default: false }
}, { timestamps: true });

const ComplaintSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name:        String,
  email:       String,
  phone:       String,
  address:     String,
  type:        String,   // Leakage, Dirty Water, etc.
  description: String,
  status:      { type: String, default: 'Pending' }, // Pending / In Progress / Resolved
  complaintId: String,   // e.g. LWC-2026-XXXXXX
  imageUrl:    String
}, { timestamps: true });

const User      = mongoose.model('User', UserSchema);
const Complaint = mongoose.model('Complaint', ComplaintSchema);

// ── Auth Middleware ──────────────────────────────────────────────
function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
}

// ── Routes ───────────────────────────────────────────────────────

// Signup
app.post('/api/signup', async (req, res) => {
  const { name, email, password, phone } = req.body;
  const hashed = await bcrypt.hash(password, 10);
  try {
    const user = await User.create({ name, email, password: hashed, phone });
    res.json({ message: 'User created' });
  } catch (e) {
    res.status(400).json({ message: 'Email already exists' });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ message: 'Invalid credentials' });

  const token = jwt.sign({ id: user._id, isAdmin: user.isAdmin }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { name: user.name, email: user.email, isAdmin: user.isAdmin } });
});

// Submit Complaint
app.post('/api/complaints', auth, async (req, res) => {
  const complaintId = 'LWC-' + Date.now();
  const complaint = await Complaint.create({ ...req.body, userId: req.user.id, complaintId });
  res.json(complaint);
});

// Get My Complaints
app.get('/api/complaints/mine', auth, async (req, res) => {
  const complaints = await Complaint.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json(complaints);
});

// Track by ID / phone / email
app.get('/api/complaints/track/:query', async (req, res) => {
  const q = req.params.query;
  const results = await Complaint.find({
    $or: [{ complaintId: q }, { phone: q }, { email: q }]
  });
  res.json(results);
});

// Admin: Get all complaints
app.get('/api/complaints/all', auth, async (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ message: 'Forbidden' });
  const complaints = await Complaint.find().populate('userId', 'name email').sort({ createdAt: -1 });
  res.json(complaints);
});

// Admin: Update status
app.patch('/api/complaints/:id/status', auth, async (req, res) => {
  if (!req.user.isAdmin) return res.status(403).json({ message: 'Forbidden' });
  const complaint = await Complaint.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  res.json(complaint);
});

app.listen(process.env.PORT || 5000, () => console.log('Server running'));
