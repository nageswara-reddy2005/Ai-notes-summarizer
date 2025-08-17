const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  name: {
    type: String,
    required: true,
    trim: true
  }
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// In-memory storage fallback (if MongoDB is not available)
const users = [];
let userIdCounter = 1;

const UserModel = mongoose.models.User || mongoose.model('User', userSchema);

// In-memory user operations for development
const InMemoryUser = {
  async create(userData) {
    const existingUser = users.find(u => u.email === userData.email);
    if (existingUser) {
      throw new Error('User already exists');
    }
    
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(userData.password, salt);
    
    const newUser = {
      _id: userIdCounter++,
      email: userData.email,
      password: hashedPassword,
      name: userData.name,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    users.push(newUser);
    return { ...newUser, password: undefined }; // Don't return password
  },
  
  async findByEmail(email) {
    return users.find(u => u.email === email);
  },
  
  async comparePassword(user, candidatePassword) {
    return bcrypt.compare(candidatePassword, user.password);
  }
};

module.exports = {
  User: UserModel,
  InMemoryUser
};
