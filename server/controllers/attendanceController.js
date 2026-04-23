const Attendance = require('../models/Attendance');
const User = require('../models/User');

// Helper: Calculate hours between two time strings
const calculateHours = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return '0h 0m';

  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);

  let diffMinutes = (outH * 60 + outM) - (inH * 60 + inM);
  if (diffMinutes < 0) diffMinutes += 24 * 60; // Handle overnight

  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  return `${hours}h ${minutes}m`;
};

// Helper: Get today's date in YYYY-MM-DD format
const getToday = () => {
  return new Date().toISOString().split('T')[0];
};

// Helper: Determine status based on check-in time
const getCheckInStatus = (timeStr) => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  const totalMinutes = hours * 60 + minutes;
  const standardTime = 9 * 60 + 30; // 9:30 AM

  if (totalMinutes > standardTime + 60) return 'late';
  return 'present';
};

// Check In
exports.checkIn = async (req, res) => {
  try {
    const today = getToday();
    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 5); // HH:MM

    // Check if already checked in today
    const existing = await Attendance.findOne({ user: req.user._id, date: today });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Already checked in today'
      });
    }

    const status = getCheckInStatus(timeStr);

    const attendance = await Attendance.create({
      user: req.user._id,
      date: today,
      checkIn: timeStr,
      status,
      location: req.body.location || ''
    });

    // Populate user info
    await attendance.populate('user', 'name email department position');

    res.status(201).json({
      success: true,
      message: `Checked in successfully at ${timeStr}`,
      data: attendance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Check Out
exports.checkOut = async (req, res) => {
  try {
    const today = getToday();
    const now = new Date();
    const timeStr = now.toTimeString().slice(0, 5);

    const attendance = await Attendance.findOne({ user: req.user._id, date: today });

    if (!attendance) {
      return res.status(400).json({
        success: false,
        message: 'No check-in record found for today. Please check in first.'
      });
    }

    if (attendance.checkOut) {
      return res.status(400).json({
        success: false,
        message: 'Already checked out today'
      });
    }

    attendance.checkOut = timeStr;
    attendance.totalHours = calculateHours(attendance.checkIn, timeStr);
    attendance.notes = req.body.notes || attendance.notes;

    // Update status based on total hours
    const [hours] = attendance.totalHours.split('h').map(Number);
    if (hours < 4) {
      attendance.status = 'half-day';
    }

    await attendance.save();
    await attendance.populate('user', 'name email department position');

    res.json({
      success: true,
      message: `Checked out successfully at ${timeStr}`,
      data: attendance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get today's attendance status for logged-in user
exports.getTodayStatus = async (req, res) => {
  try {
    const today = getToday();
    const attendance = await Attendance.findOne({ user: req.user._id, date: today });

    res.json({
      success: true,
      data: attendance || null
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get attendance history for logged-in user
exports.getMyAttendance = async (req, res) => {
  try {
    const { startDate, endDate, page = 1, limit = 30 } = req.query;

    const query = { user: req.user._id };

    if (startDate) query.date = { ...query.date, $gte: startDate };
    if (endDate) query.date = { ...query.date, $lte: endDate };

    const total = await Attendance.countDocuments(query);
    const records = await Attendance.find(query)
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: {
        records,
        pagination: {
          total,
          page: parseInt(page),
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get all attendance records (Admin only)
exports.getAllAttendance = async (req, res) => {
  try {
    const { date, startDate, endDate, userId, status, department, page = 1, limit = 30 } = req.query;

    const query = {};

    if (userId) query.user = userId;
    if (status) query.status = status;

    if (date) {
      query.date = date;
    } else {
      if (startDate || endDate) {
        query.date = {};
        if (startDate) query.date.$gte = startDate;
        if (endDate) query.date.$lte = endDate;
      }
    }

    // Filter by department via user lookup
    if (department) {
      const users = await User.find({ department: { $regex: department, $options: 'i' } }).select('_id');
      query.user = { $in: users.map(u => u._id) };
    }

    const total = await Attendance.countDocuments(query);
    const records = await Attendance.find(query)
      .populate('user', 'name email department position')
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: {
        records,
        pagination: {
          total,
          page: parseInt(page),
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get dashboard stats (Admin)
exports.getDashboardStats = async (req, res) => {
  try {
    const today = getToday();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const sevenDaysStr = sevenDaysAgo.toISOString().split('T')[0];

    // Total employees
    const totalEmployees = await User.countDocuments({ role: 'employee', isActive: true });
    const totalUsers = await User.countDocuments({ isActive: true });

    // Today's attendance
    const todayPresent = await Attendance.countDocuments({ date: today, status: { $in: ['present', 'late', 'half-day'] } });
    const todayLate = await Attendance.countDocuments({ date: today, status: 'late' });
    const todayAbsent = totalEmployees - todayPresent;
    const todayHalfDay = await Attendance.countDocuments({ date: today, status: 'half-day' });

    // Weekly stats
    const weekRecords = await Attendance.find({
      date: { $gte: sevenDaysStr, $lte: today }
    }).populate('user', 'name department');

    // Weekly trend data
    const dailyCounts = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const count = await Attendance.countDocuments({
        date: dateStr,
        status: { $in: ['present', 'late', 'half-day'] }
      });
      dailyCounts[dayName] = count;
    }

    // Department distribution
    const departments = await User.aggregate([
      { $match: { role: 'employee', isActive: true } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        today: {
          present: todayPresent,
          absent: todayAbsent,
          late: todayLate,
          halfDay: todayHalfDay,
          total: totalEmployees,
          attendanceRate: totalEmployees > 0 ? Math.round((todayPresent / totalEmployees) * 100) : 0
        },
        weeklyTrend: dailyCounts,
        departments,
        totalEmployees,
        totalUsers,
        weekRecords: weekRecords.length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get employee dashboard stats
exports.getEmployeeStats = async (req, res) => {
  try {
    const today = getToday();
    const currentMonth = today.slice(0, 7); // YYYY-MM
    const currentMonthPattern = `^${currentMonth}`;

    const monthRecords = await Attendance.find({
      user: req.user._id,
      date: { $regex: currentMonthPattern }
    });

    const presentDays = monthRecords.filter(r => ['present', 'late'].includes(r.status)).length;
    const lateDays = monthRecords.filter(r => r.status === 'late').length;
    const halfDays = monthRecords.filter(r => r.status === 'half-day').length;
    const leaveDays = monthRecords.filter(r => r.status === 'leave').length;

    const todayRecord = await Attendance.findOne({ user: req.user._id, date: today });

    // Last 7 days records
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const sevenDaysStr = sevenDaysAgo.toISOString().split('T')[0];

    const weekRecords = await Attendance.find({
      user: req.user._id,
      date: { $gte: sevenDaysStr, $lte: today }
    }).sort({ date: 1 });

    const weeklyTrend = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const record = weekRecords.find(r => r.date === dateStr);
      weeklyTrend[dayName] = record ? record.status : 'none';
    }

    res.json({
      success: true,
      data: {
        today: todayRecord || null,
        month: {
          present: presentDays,
          late: lateDays,
          halfDay: halfDays,
          leave: leaveDays,
          totalWorkingDays: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate()
        },
        weeklyTrend
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Mark attendance manually (Admin)
exports.markAttendance = async (req, res) => {
  try {
    const { userId, date, status, checkIn, checkOut, notes } = req.body;

    const userExists = await User.findById(userId);
    if (!userExists) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    let attendance = await Attendance.findOne({ user: userId, date });

    if (attendance) {
      // Update existing
      if (status) attendance.status = status;
      if (checkIn) attendance.checkIn = checkIn;
      if (checkOut) attendance.checkOut = checkOut;
      if (notes) attendance.notes = notes;
      if (checkIn && checkOut) {
        attendance.totalHours = calculateHours(checkIn, checkOut);
      }
      await attendance.save();
    } else {
      // Create new
      const totalHours = (checkIn && checkOut) ? calculateHours(checkIn, checkOut) : '0h 0m';
      attendance = await Attendance.create({
        user: userId,
        date,
        checkIn: checkIn || null,
        checkOut: checkOut || null,
        status: status || 'present',
        totalHours,
        notes: notes || ''
      });
    }

    await attendance.populate('user', 'name email department position');

    res.json({
      success: true,
      message: 'Attendance marked successfully',
      data: attendance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Delete attendance record (Admin)
exports.deleteAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.findByIdAndDelete(req.params.id);

    if (!attendance) {
      return res.status(404).json({
        success: false,
        message: 'Attendance record not found'
      });
    }

    res.json({
      success: true,
      message: 'Attendance record deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};