const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const {
  checkIn,
  checkOut,
  getTodayStatus,
  getMyAttendance,
  getAllAttendance,
  getDashboardStats,
  getEmployeeStats,
  markAttendance,
  deleteAttendance
} = require('../controllers/attendanceController');

// Employee routes
router.post('/check-in', protect, checkIn);
router.post('/check-out', protect, checkOut);
router.get('/today', protect, getTodayStatus);
router.get('/my', protect, getMyAttendance);
router.get('/employee-stats', protect, getEmployeeStats);

// Admin routes
router.get('/dashboard-stats', protect, adminOnly, getDashboardStats);
router.get('/all', protect, adminOnly, getAllAttendance);
router.post('/mark', protect, adminOnly, markAttendance);
router.delete('/:id', protect, adminOnly, deleteAttendance);

module.exports = router;