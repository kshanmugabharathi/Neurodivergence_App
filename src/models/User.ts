import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot be more than 50 characters']
  },
  age: {
    type: Number,
    required: [true, 'Age is required'],
    min: [1, 'Age must be at least 1'],
    max: [120, 'Age cannot be more than 120']
  },
  place: {
    type: String,
    required: [true, 'Place is required'],
    trim: true,
    maxlength: [100, 'Place cannot be more than 100 characters']
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    maxlength: [100, 'Email cannot be more than 100 characters']
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: {
    type: Date,
    default: Date.now
  },
  totalSessions: {
    type: Number,
    default: 0
  },
  averageScore: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
})

// Create a compound index for name and place to help with user identification
userSchema.index({ name: 1, place: 1 })

// Virtual for user identification
userSchema.virtual('identifier').get(function() {
  return `${this.name}-${this.place}-${this.age}`
})

export default mongoose.models.User || mongoose.model('User', userSchema)
