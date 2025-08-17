const express = require('express');
const jwt = require('jsonwebtoken');
const { User, InMemoryUser } = require('../models/User');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Helper function to generate JWT token
const generateToken = (userId, email) => {
  return jwt.sign(
    { userId, email },
    process.env.JWT_SECRET || 'fallback_secret',
    { expiresIn: '24h' }
  );
};

// Register endpoint
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validation
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    let user;
    
    // Try MongoDB first, fallback to in-memory
    if (process.env.MONGODB_URI) {
      try {
        user = new User({ name, email, password });
        await user.save();
        user = user.toObject();
        delete user.password;
      } catch (error) {
        if (error.code === 11000) {
          return res.status(400).json({ error: 'User already exists' });
        }
        throw error;
      }
    } else {
      // Use in-memory storage
      try {
        user = await InMemoryUser.create({ name, email, password });
      } catch (error) {
        if (error.message === 'User already exists') {
          return res.status(400).json({ error: 'User already exists' });
        }
        throw error;
      }
    }

    const token = generateToken(user._id, user.email);

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    let user;
    let isValidPassword = false;

    // Try MongoDB first, fallback to in-memory
    if (process.env.MONGODB_URI) {
      user = await User.findOne({ email });
      if (user) {
        isValidPassword = await user.comparePassword(password);
      }
    } else {
      // Use in-memory storage
      user = await InMemoryUser.findByEmail(email);
      if (user) {
        isValidPassword = await InMemoryUser.comparePassword(user, password);
      }
    }

    if (!user || !isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken(user._id, user.email);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user endpoint
router.get('/me', authenticateToken, async (req, res) => {
  try {
    let user;

    if (process.env.MONGODB_URI) {
      user = await User.findById(req.user.userId).select('-password');
    } else {
      // Use in-memory storage
      const users = require('../models/User').InMemoryUser;
      user = await users.findByEmail(req.user.email);
      if (user) {
        user = { ...user, password: undefined };
      }
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user information' });
  }
});

module.exports = router;
