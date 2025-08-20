import mongoose from 'mongoose'

const gameResultSchema = new mongoose.Schema({
  gameId: {
    type: String,
    required: true,
    enum: ['color', 'gesture', 'spinning', 'attention']
  },
  gameName: {
    type: String,
    required: true
  },
  score: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  timeSpent: {
    type: Number,
    required: true,
    min: 0
  },
  attempts: {
    type: Number,
    required: true,
    min: 0
  },
  completed: {
    type: Boolean,
    default: true
  },
  details: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
})

const behaviorMetricsSchema = new mongoose.Schema({
  eyeContact: [{
    type: Number,
    min: 0,
    max: 1
  }],
  emotions: [{
    type: String,
    enum: ['neutral', 'happy', 'sad', 'surprised', 'angry', 'fearful', 'disgusted']
  }],
  gestures: [{
    type: String
  }],
  attentionSpan: [{
    type: Number,
    min: 0
  }]
})

const sessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  user: {
    name: {
      type: String,
      required: true
    },
    age: {
      type: Number,
      required: true
    },
    place: {
      type: String,
      required: true
    }
  },
  games: [gameResultSchema],
  behaviorMetrics: behaviorMetricsSchema,
  overallScore: {
    type: Number,
    required: true,
    min: 0,
    max: 10
  },
  riskLevel: {
    type: String,
    required: true,
    enum: ['Low', 'Moderate', 'High']
  },
  recommendations: [{
    type: String
  }],
  sessionDuration: {
    type: Number,
    min: 0
  },
  deviceInfo: {
    userAgent: String,
    screenResolution: String,
    timezone: String
  },
  mediaPipeStats: {
    faceDetectionRate: Number,
    handDetectionRate: Number,
    averageEyeContact: Number,
    emotionVariety: Number
  }
}, {
  timestamps: true
})

// Indexes for better query performance
sessionSchema.index({ userId: 1, createdAt: -1 })
sessionSchema.index({ riskLevel: 1, createdAt: -1 })
sessionSchema.index({ 'user.place': 1, createdAt: -1 })

// Virtual for session summary
sessionSchema.virtual('summary').get(function() {
  return {
    totalGames: this.games.length,
    averageGameScore: this.games.reduce((sum, game) => sum + game.score, 0) / this.games.length,
    totalTime: this.games.reduce((sum, game) => sum + game.timeSpent, 0),
    riskLevel: this.riskLevel
  }
})

export default mongoose.models.Session || mongoose.model('Session', sessionSchema)
