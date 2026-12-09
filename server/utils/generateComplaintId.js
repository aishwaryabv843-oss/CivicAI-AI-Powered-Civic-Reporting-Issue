const Complaint = require('../models/Complaint');

const generateComplaintId = async () => {
  const year = new Date().getFullYear();
  const random6 = Math.floor(100000 + Math.random() * 900000);
  const tsSuffix = Date.now().toString(36).toUpperCase().slice(-3);
  return `CIV-${year}-${tsSuffix}${random6}`;
};

module.exports = generateComplaintId;
