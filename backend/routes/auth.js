const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const router = express.Router();

const { generateToken, authenticateToken } = require('../middleware/auth');
const { findUser, addUser, findUserById } = require('../utils/dataUtils');

// Register endpoint
router.post('/register', async (req, res) => {
  try {
    const { 
      name, 
      department, 
      email, 
      password, 
      confirmPassword, 
      role, 
      registerNumber, 
      facultyId 
    } = req.body;

    // Validation
    if (!name || !department || !email || !password || !confirmPassword || !role) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be filled'
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long'
      });
    }

    // Check if user already exists
    const existingUser = findUser(email);
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'User with this email already exists'
      });
    }

    // Additional checks for role-specific identifiers
    if (role === 'student' && !registerNumber) {
      return res.status(400).json({
        success: false,
        message: 'Register number is required for students'
      });
    }

    if ((role === 'advisor' || role === 'hod') && !facultyId) {
      return res.status(400).json({
        success: false,
        message: 'Faculty ID is required for advisors and HODs'
      });
    }

    // Check for duplicate register number or faculty ID
    const users = require('../utils/dataUtils').getUsers();
    const duplicateUser = users.find(user => {
      if (role === 'student' && user.registerNumber === registerNumber) {
        return true;
      }
      if ((role === 'advisor' || role === 'hod') && user.facultyId === facultyId) {
        return true;
      }
      return false;
    });

    if (duplicateUser) {
      return res.status(400).json({
        success: false,
        message: `${role === 'student' ? 'Register number' : 'Faculty ID'} already exists`
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user
    const newUser = {
      id: uuidv4(),
      name,
      department,
      email,
      password: hashedPassword,
      role,
      createdAt: new Date().toISOString(),
      ...(role === 'student' && { registerNumber }),
      ...(role === 'advisor' && { facultyId }),
      ...(role === 'hod' && { facultyId })
    };

    // Save user
    const userSaved = addUser(newUser);
    if (!userSaved) {
      return res.status(500).json({
        success: false,
        message: 'Failed to register user'
      });
    }

    // Generate token
    const token = generateToken(newUser);

    // Remove password from response
    const { password: _, ...userWithoutPassword } = newUser;

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: userWithoutPassword,
      token
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    const { identifier, password, role } = req.body;

    // Validation
    if (!identifier || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Identifier, password, and role are required'
      });
    }

    // Find user by email, register number, or faculty ID
    const user = findUser(identifier);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if role matches
    if (user.role !== role) {
      return res.status(401).json({
        success: false,
        message: 'Invalid role for this user'
      });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate token
    const token = generateToken(user);

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: 'Login successful',
      user: userWithoutPassword,
      token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get current user info
router.get('/me', authenticateToken, (req, res) => {
  try {
    const user = findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      user: userWithoutPassword
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
