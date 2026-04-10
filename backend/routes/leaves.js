const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

const { authenticateToken, authorizeRole } = require('../middleware/auth');
const { 
  addLeave, 
  updateLeave, 
  getLeavesByUserId, 
  getLeavesByDepartment,
  getLeaves,
  findUserById
} = require('../utils/dataUtils');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads');
    if (!require('fs').existsSync(uploadDir)) {
      require('fs').mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only JPEG, JPG, PNG, PDF, DOC, DOCX files are allowed'));
    }
  }
});

// Apply for leave (Student only)
router.post('/apply', authenticateToken, authorizeRole(['student']), upload.single('document'), async (req, res) => {
  try {
    const { leaveType, fromDate, toDate, reason } = req.body;
    const studentId = req.user.id;

    // Validation
    if (!leaveType || !fromDate || !toDate || !reason) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be filled'
      });
    }

    // Validate leave type
    const validLeaveTypes = ['sick', 'casual', 'emergency'];
    if (!validLeaveTypes.includes(leaveType.toLowerCase())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid leave type'
      });
    }

    // Validate dates
    const from = new Date(fromDate);
    const to = new Date(toDate);
    
    if (from > to) {
      return res.status(400).json({
        success: false,
        message: 'From date cannot be after to date'
      });
    }

    if (from < new Date().setHours(0, 0, 0, 0)) {
      return res.status(400).json({
        success: false,
        message: 'From date cannot be in the past'
      });
    }

    // Get student info
    const student = findUserById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Create new leave request
    const newLeave = {
      id: uuidv4(),
      studentId,
      studentName: student.name,
      registerNumber: student.registerNumber,
      department: student.department,
      leaveType: leaveType.toLowerCase(),
      fromDate,
      toDate,
      reason,
      status: 'pending',
      documentPath: req.file ? req.file.filename : null,
      createdAt: new Date().toISOString(),
      advisorRemarks: null,
      hodRemarks: null,
      advisorActionDate: null,
      hodActionDate: null
    };

    // Save leave request
    const leaveSaved = addLeave(newLeave);
    if (!leaveSaved) {
      return res.status(500).json({
        success: false,
        message: 'Failed to submit leave request'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Leave request submitted successfully',
      leave: newLeave
    });

  } catch (error) {
    console.error('Apply leave error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get student's leave history
router.get('/my-leaves', authenticateToken, authorizeRole(['student']), (req, res) => {
  try {
    const studentId = req.user.id;
    const leaves = getLeavesByUserId(studentId);
    
    // Sort by creation date (newest first)
    leaves.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      leaves
    });

  } catch (error) {
    console.error('Get student leaves error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get all department leaves (Advisor and HOD)
router.get('/department', authenticateToken, authorizeRole(['advisor', 'hod']), (req, res) => {
  try {
    const department = req.user.department;
    const { status, startDate, endDate } = req.query;
    
    let leaves = getLeavesByDepartment(department);

    // Filter by status if provided
    if (status) {
      leaves = leaves.filter(leave => leave.status === status);
    }

    // Filter by date range if provided
    if (startDate && endDate) {
      leaves = leaves.filter(leave => {
        const leaveDate = new Date(leave.fromDate);
        return leaveDate >= new Date(startDate) && leaveDate <= new Date(endDate);
      });
    }

    // Sort by creation date (newest first)
    leaves.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      leaves
    });

  } catch (error) {
    console.error('Get department leaves error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Advisor action on leave
router.put('/advisor-action/:leaveId', authenticateToken, authorizeRole(['advisor']), (req, res) => {
  try {
    const { leaveId } = req.params;
    const { action, remarks } = req.body;
    const advisorId = req.user.id;

    // Validation
    if (!action || !['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid action'
      });
    }

    // Get all leaves and find the specific one
    const leaves = getLeaves();
    const leaveIndex = leaves.findIndex(leave => leave.id === leaveId);

    if (leaveIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }

    const leave = leaves[leaveIndex];

    // Check if leave belongs to advisor's department
    if (leave.department !== req.user.department) {
      return res.status(403).json({
        success: false,
        message: 'You can only act on leaves from your department'
      });
    }

    // Check if leave is in pending status
    if (leave.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Leave request is not in pending status'
      });
    }

    // Update leave
    const updatedLeave = {
      ...leave,
      status: action === 'approve' ? 'advisor_approved' : 'rejected',
      advisorRemarks: remarks || null,
      advisorActionDate: new Date().toISOString()
    };

    leaves[leaveIndex] = updatedLeave;
    const leaveUpdated = require('../utils/dataUtils').saveLeaves(leaves);

    if (!leaveUpdated) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update leave request'
      });
    }

    res.json({
      success: true,
      message: `Leave request ${action}d successfully`,
      leave: updatedLeave
    });

  } catch (error) {
    console.error('Advisor action error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// HOD action on leave
router.put('/hod-action/:leaveId', authenticateToken, authorizeRole(['hod']), (req, res) => {
  try {
    const { leaveId } = req.params;
    const { action, remarks } = req.body;

    // Validation
    if (!action || !['approve', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid action'
      });
    }

    // Get all leaves and find the specific one
    const leaves = getLeaves();
    const leaveIndex = leaves.findIndex(leave => leave.id === leaveId);

    if (leaveIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }

    const leave = leaves[leaveIndex];

    // Check if leave belongs to HOD's department
    if (leave.department !== req.user.department) {
      return res.status(403).json({
        success: false,
        message: 'You can only act on leaves from your department'
      });
    }

    // Check if leave is in advisor_approved status
    if (leave.status !== 'advisor_approved') {
      return res.status(400).json({
        success: false,
        message: 'Leave request must be advisor approved first'
      });
    }

    // Update leave
    const updatedLeave = {
      ...leave,
      status: action === 'approve' ? 'hod_approved' : 'rejected',
      hodRemarks: remarks || null,
      hodActionDate: new Date().toISOString()
    };

    leaves[leaveIndex] = updatedLeave;
    const leaveUpdated = require('../utils/dataUtils').saveLeaves(leaves);

    if (!leaveUpdated) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update leave request'
      });
    }

    res.json({
      success: true,
      message: `Leave request ${action}d successfully`,
      leave: updatedLeave
    });

  } catch (error) {
    console.error('HOD action error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Cancel leave request (Student only - before approval)
router.put('/cancel/:leaveId', authenticateToken, authorizeRole(['student']), (req, res) => {
  try {
    const { leaveId } = req.params;
    const studentId = req.user.id;

    // Get all leaves and find the specific one
    const leaves = getLeaves();
    const leaveIndex = leaves.findIndex(leave => leave.id === leaveId);

    if (leaveIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found'
      });
    }

    const leave = leaves[leaveIndex];

    // Check if leave belongs to the student
    if (leave.studentId !== studentId) {
      return res.status(403).json({
        success: false,
        message: 'You can only cancel your own leave requests'
      });
    }

    // Check if leave is in pending status
    if (leave.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel leave request once it has been processed'
      });
    }

    // Update leave status
    const updatedLeave = {
      ...leave,
      status: 'cancelled'
    };

    leaves[leaveIndex] = updatedLeave;
    const leaveUpdated = require('../utils/dataUtils').saveLeaves(leaves);

    if (!leaveUpdated) {
      return res.status(500).json({
        success: false,
        message: 'Failed to cancel leave request'
      });
    }

    res.json({
      success: true,
      message: 'Leave request cancelled successfully',
      leave: updatedLeave
    });

  } catch (error) {
    console.error('Cancel leave error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get analytics (HOD only)
router.get('/analytics', authenticateToken, authorizeRole(['hod']), (req, res) => {
  try {
    const department = req.user.department;
    const leaves = getLeavesByDepartment(department);

    const analytics = {
      totalLeaves: leaves.length,
      pendingLeaves: leaves.filter(l => l.status === 'pending').length,
      advisorApprovedLeaves: leaves.filter(l => l.status === 'advisor_approved').length,
      hodApprovedLeaves: leaves.filter(l => l.status === 'hod_approved').length,
      rejectedLeaves: leaves.filter(l => l.status === 'rejected').length,
      cancelledLeaves: leaves.filter(l => l.status === 'cancelled').length,
      leaveTypeBreakdown: {
        sick: leaves.filter(l => l.leaveType === 'sick').length,
        casual: leaves.filter(l => l.leaveType === 'casual').length,
        emergency: leaves.filter(l => l.leaveType === 'emergency').length
      }
    };

    res.json({
      success: true,
      analytics
    });

  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
