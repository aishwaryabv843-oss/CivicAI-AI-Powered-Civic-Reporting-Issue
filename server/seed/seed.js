/**
 * Seeds the database with demo accounts, departments, and a handful of
 * sample complaints so the app can be demonstrated immediately.
 *
 * Run with: npm run seed  (from /server, with .env configured)
 *
 * By default the seed script is SAFE – it checks whether demo accounts
 * already exist and SKIPS creating them if they do, so running it multiple
 * times does not duplicate data or wipe real complaints.
 *
 * To fully reset and recreate all seed data (WARNING: this deletes everything):
 *   npm run seed -- --force
 *
 * All accounts are clearly fake/demo. No real personal information is used.
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const User = require('../models/User');
const Department = require('../models/Department');
const Complaint = require('../models/Complaint');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const StatusHistory = require('../models/StatusHistory');
const Upvote = require('../models/Upvote');

const { DEFAULT_DEPARTMENT_SEED } = require('../config/constants');
const generateComplaintId = require('../utils/generateComplaintId');

const DEMO_PASSWORD = 'Demo@123';
const FORCE_RESET = process.argv.includes('--force');

async function run() {
  await connectDB();

  if (FORCE_RESET) {
    console.log('[seed] --force flag detected. Clearing ALL collections...');
    console.log('[seed] WARNING: This will delete ALL users, complaints, and related data!');
    await Promise.all([
      User.deleteMany({}),
      Department.deleteMany({}),
      Complaint.deleteMany({}),
      Comment.deleteMany({}),
      Notification.deleteMany({}),
      StatusHistory.deleteMany({}),
      Upvote.deleteMany({}),
    ]);
    console.log('[seed] Collections cleared.');
  } else {
    // Safe mode: check if demo data already exists
    const existingAdmin = await User.findOne({ email: 'admin@civicai.demo' });
    if (existingAdmin) {
      console.log('[seed] Demo data already exists (admin@civicai.demo found). Skipping seed.');
      console.log('[seed] To reset all data: npm run seed -- --force');
      console.log('\n[seed] Existing demo accounts (password: %s)\n', DEMO_PASSWORD);
      console.log('  Admin:               admin@civicai.demo');
      console.log('  Authority (Roads):   roads.officer@civicai.demo');
      console.log('  Authority (Sanit.):  sanitation.officer@civicai.demo');
      console.log('  Authority (Water):   water.officer@civicai.demo');
      console.log('  Citizen:             citizen1@civicai.demo');
      console.log('  Citizen:             citizen2@civicai.demo\n');
      await mongoose.connection.close();
      process.exit(0);
    }
    console.log('[seed] No existing demo data found. Creating fresh seed data...');
  }

  console.log('[seed] Creating admin...');
  const admin = await User.create({
    name: 'Asha Rao (Demo Admin)',
    email: 'admin@civicai.demo',
    password: DEMO_PASSWORD,
    phone: '9000000001',
    role: 'admin',
  });

  console.log('[seed] Creating departments...');
  const departments = {};
  for (const d of DEFAULT_DEPARTMENT_SEED) {
    const dept = await Department.create({
      name: d.name,
      categories: d.categories,
      wards: [], // serves all demo wards by default
      contactEmail: `${d.name.toLowerCase().replace(/[^a-z]+/g, '.')}@civicai.demo`,
      active: true,
    });
    departments[d.name] = dept;
  }

  console.log('[seed] Creating authority accounts...');
  const roadsAuthority = await User.create({
    name: 'Ramesh Kumar (Demo Roads Officer)',
    email: 'roads.officer@civicai.demo',
    password: DEMO_PASSWORD,
    phone: '9000000002',
    role: 'authority',
    ward: 'Demo Ward 101',
    department: departments['Roads and Infrastructure Department']._id,
  });
  await Department.findByIdAndUpdate(departments['Roads and Infrastructure Department']._id, {
    $addToSet: { authorityIds: roadsAuthority._id },
  });

  const sanitationAuthority = await User.create({
    name: 'Lakshmi Devi (Demo Sanitation Officer)',
    email: 'sanitation.officer@civicai.demo',
    password: DEMO_PASSWORD,
    phone: '9000000003',
    role: 'authority',
    ward: 'Demo Ward 102',
    department: departments['Municipal Sanitation Department']._id,
  });
  await Department.findByIdAndUpdate(departments['Municipal Sanitation Department']._id, {
    $addToSet: { authorityIds: sanitationAuthority._id },
  });

  const waterAuthority = await User.create({
    name: 'Suresh Babu (Demo Water Supply Officer)',
    email: 'water.officer@civicai.demo',
    password: DEMO_PASSWORD,
    phone: '9000000004',
    role: 'authority',
    ward: 'Demo Ward 103',
    department: departments['Water Supply Department']._id,
  });
  await Department.findByIdAndUpdate(departments['Water Supply Department']._id, {
    $addToSet: { authorityIds: waterAuthority._id },
  });

  console.log('[seed] Creating citizen accounts...');
  const citizen1 = await User.create({
    name: 'Priya Sharma (Demo Citizen)',
    email: 'citizen1@civicai.demo',
    password: DEMO_PASSWORD,
    phone: '9000000005',
    role: 'citizen',
  });
  const citizen2 = await User.create({
    name: 'Arjun Nair (Demo Citizen)',
    email: 'citizen2@civicai.demo',
    password: DEMO_PASSWORD,
    phone: '9000000006',
    role: 'citizen',
  });

  console.log('[seed] Creating sample complaints...');

  const sampleComplaints = [
    {
      title: 'Pothole reported',
      description: 'Large pothole observed in the middle of the road, demo sample data.',
      category: 'Pothole',
      severity: 'HIGH',
      priority: 'HIGH',
      priorityReason: 'AI assessed severity HIGH and priority HIGH; seed demo data.',
      confidence: 0.94,
      aiSource: 'mock',
      department: departments['Roads and Infrastructure Department']._id,
      assignedAuthority: roadsAuthority._id,
      status: 'IN_PROGRESS',
      coordinates: [77.5820, 12.9750],
      ward: 'Demo Ward 101',
      constituency: 'Bengaluru Central (Demo)',
      boundarySource: 'demo',
      address: 'Example Road, Demo Ward 101, Bengaluru',
      reportedBy: citizen1._id,
      image: '/uploads/demo-pothole.jpg',
    },
    {
      title: 'Garbage Dump reported',
      description: 'Uncollected garbage pile near the market entrance, demo sample data.',
      category: 'Garbage Dump',
      severity: 'MEDIUM',
      priority: 'MEDIUM',
      priorityReason: 'AI assessed severity MEDIUM and priority MEDIUM; seed demo data.',
      confidence: 0.88,
      aiSource: 'mock',
      department: departments['Municipal Sanitation Department']._id,
      assignedAuthority: sanitationAuthority._id,
      status: 'ASSIGNED',
      coordinates: [77.6050, 12.9800],
      ward: 'Demo Ward 102',
      constituency: 'Bengaluru Central (Demo)',
      boundarySource: 'demo',
      address: 'Market Street, Demo Ward 102, Bengaluru',
      reportedBy: citizen2._id,
      image: '/uploads/demo-garbage.jpg',
    },
    {
      title: 'Water Leakage reported',
      description: 'Continuous water leakage from a broken pipe, demo sample data.',
      category: 'Water Leakage',
      severity: 'MEDIUM',
      priority: 'HIGH',
      priorityReason: 'AI assessed severity MEDIUM and priority HIGH; seed demo data.',
      confidence: 0.81,
      aiSource: 'mock',
      department: departments['Water Supply Department']._id,
      assignedAuthority: waterAuthority._id,
      status: 'RESOLVED',
      coordinates: [77.5800, 12.9550],
      ward: 'Demo Ward 103',
      constituency: 'Bengaluru South (Demo)',
      boundarySource: 'demo',
      address: 'Lake View Road, Demo Ward 103, Bengaluru',
      reportedBy: citizen1._id,
      image: '/uploads/demo-leak.jpg',
      resolutionImage: '/uploads/demo-leak-resolved.jpg',
      resolutionNote: 'Pipe replaced and leak sealed by demo water department team.',
      resolvedAt: new Date(),
    },
    {
      title: 'Broken Streetlight reported',
      description: 'Streetlight has been non-functional for several nights, demo sample data.',
      category: 'Broken Streetlight',
      severity: 'LOW',
      priority: 'MEDIUM',
      priorityReason: 'AI assessed severity LOW and priority MEDIUM; seed demo data.',
      confidence: 0.9,
      aiSource: 'mock',
      department: departments['Electrical / Street Lighting Department']._id,
      assignedAuthority: null,
      status: 'REPORTED',
      coordinates: [77.6120, 12.9520],
      ward: 'Demo Ward 104',
      constituency: 'Bengaluru South (Demo)',
      boundarySource: 'demo',
      address: 'Park Avenue, Demo Ward 104, Bengaluru',
      reportedBy: citizen2._id,
      image: '/uploads/demo-streetlight.jpg',
    },
  ];

  const createdComplaints = [];
  for (const c of sampleComplaints) {
    const complaintId = await generateComplaintId();
    const complaint = await Complaint.create({
      complaintId,
      title: c.title,
      description: c.description,
      image: c.image,
      category: c.category,
      confidence: c.confidence,
      aiSource: c.aiSource,
      severity: c.severity,
      priority: c.priority,
      priorityReason: c.priorityReason,
      department: c.department,
      assignedAuthority: c.assignedAuthority,
      status: c.status,
      location: { type: 'Point', coordinates: c.coordinates },
      address: c.address,
      ward: c.ward,
      constituency: c.constituency,
      boundarySource: c.boundarySource,
      reportedBy: c.reportedBy,
      resolutionImage: c.resolutionImage || null,
      resolutionNote: c.resolutionNote || '',
      resolvedAt: c.resolvedAt || null,
    });

    await StatusHistory.create({
      complaintId: complaint._id,
      status: 'REPORTED',
      changedBy: c.reportedBy,
      remarks: 'Complaint submitted by citizen (seed data).',
    });
    if (complaint.status !== 'REPORTED') {
      await StatusHistory.create({
        complaintId: complaint._id,
        status: complaint.status,
        changedBy: c.assignedAuthority || admin._id,
        remarks: `Status set to ${complaint.status} (seed data).`,
      });
    }

    createdComplaints.push(complaint);
  }

  console.log('[seed] Adding a sample comment and upvote...');
  await Comment.create({
    complaintId: createdComplaints[0]._id,
    userId: citizen2._id,
    message: 'This pothole almost damaged my scooter tyre. Please fix urgently!',
  });
  createdComplaints[0].commentsCount += 1;
  createdComplaints[0].upvoteCount += 1;
  await createdComplaints[0].save();
  await Upvote.create({ complaintId: createdComplaints[0]._id, userId: citizen2._id });

  console.log('\n[seed] Done! Demo accounts (all use password: %s)\n', DEMO_PASSWORD);
  console.log('  Admin:               admin@civicai.demo');
  console.log('  Authority (Roads):   roads.officer@civicai.demo');
  console.log('  Authority (Sanit.):  sanitation.officer@civicai.demo');
  console.log('  Authority (Water):   water.officer@civicai.demo');
  console.log('  Citizen:             citizen1@civicai.demo');
  console.log('  Citizen:             citizen2@civicai.demo\n');

  await mongoose.connection.close();
  process.exit(0);
}

run().catch((err) => {
  console.error('[seed] Failed:', err.message || err);
  process.exit(1);
});
