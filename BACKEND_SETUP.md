# 🗄️ Backend Setup Guide - MongoDB Integration

This guide will help you set up the MongoDB backend for the Neurodivergence App.

## 📋 Prerequisites

1. **Node.js** (v18 or higher)
2. **MongoDB** (local or cloud)
3. **npm** or **yarn**

## 🚀 Quick Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. MongoDB Setup

#### Option A: Local MongoDB

1. **Install MongoDB Community Edition:**
   - [Windows](https://docs.mongodb.com/manual/tutorial/install-mongodb-on-windows/)
   - [macOS](https://docs.mongodb.com/manual/tutorial/install-mongodb-on-os-x/)
   - [Linux](https://docs.mongodb.com/manual/administration/install-on-linux/)

2. **Start MongoDB service:**
   ```bash
   # Windows
   net start MongoDB
   
   # macOS/Linux
   sudo systemctl start mongod
   ```

3. **Create database:**
   ```bash
   mongosh
   use neurodivergence-app
   ```

#### Option B: MongoDB Atlas (Cloud - Recommended)

1. **Create MongoDB Atlas account:**
   - Go to [MongoDB Atlas](https://www.mongodb.com/atlas)
   - Sign up for free account
   - Create a new cluster (free tier available)

2. **Get connection string:**
   - Click "Connect" on your cluster
   - Choose "Connect your application"
   - Copy the connection string

### 3. Environment Configuration

1. **Create `.env.local` file:**
   ```bash
   cp env.example .env.local
   ```

2. **Update MongoDB URI:**
   ```env
   # For local MongoDB
   MONGODB_URI=mongodb://localhost:27017/neurodivergence-app
   
   # For MongoDB Atlas
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/neurodivergence-app?retryWrites=true&w=majority
   ```

### 4. Start Development Server

```bash
npm run dev
```

## 📊 Database Schema

### Users Collection
```javascript
{
  _id: ObjectId,
  name: String,           // Child's name
  age: Number,           // Child's age
  place: String,         // City/Town
  email: String,         // Optional
  createdAt: Date,
  lastLogin: Date,
  totalSessions: Number,
  averageScore: Number
}
```

### Sessions Collection
```javascript
{
  _id: ObjectId,
  userId: ObjectId,      // Reference to User
  user: {
    name: String,
    age: Number,
    place: String
  },
  games: [{
    gameId: String,      // 'color', 'gesture', 'spinning', 'attention'
    gameName: String,
    score: Number,
    timeSpent: Number,
    attempts: Number,
    completed: Boolean,
    details: Object
  }],
  behaviorMetrics: {
    eyeContact: [Number],
    emotions: [String],
    gestures: [String],
    attentionSpan: [Number]
  },
  overallScore: Number,  // 0-10 risk level
  riskLevel: String,     // 'Low', 'Moderate', 'High'
  recommendations: [String],
  sessionDuration: Number,
  deviceInfo: Object,
  mediaPipeStats: Object,
  createdAt: Date,
  updatedAt: Date
}
```

## 🔌 API Endpoints

### Users API
- `POST /api/users` - Create or find user
- `GET /api/users` - Search users

### Sessions API
- `POST /api/sessions` - Save session data
- `GET /api/sessions` - Get sessions with filters

### Analytics API
- `GET /api/analytics` - Get analytics data

## 🛠️ Development Features

### ✅ What's Working
- **User Management**: Create, find, and track users
- **Session Storage**: Save complete game sessions with behavioral data
- **Analytics**: Generate insights from stored data
- **Error Handling**: Robust error handling and fallbacks
- **Data Validation**: Input validation and sanitization
- **Indexing**: Optimized database queries
- **Backup**: localStorage fallback if database fails

### 🔧 Key Features
- **Real-time Data**: MediaPipe detection data stored
- **User Tracking**: Session history and progress
- **Analytics**: Risk level distribution, game performance
- **Device Info**: Browser and device tracking
- **Place-based Analysis**: Geographic data analysis

## 🚨 Troubleshooting

### Common Issues

1. **MongoDB Connection Failed**
   ```bash
   # Check if MongoDB is running
   mongosh
   
   # Check connection string
   echo $MONGODB_URI
   ```

2. **API Routes Not Working**
   ```bash
   # Check if server is running
   curl http://localhost:3000/api/users
   
   # Check console for errors
   npm run dev
   ```

3. **Environment Variables**
   ```bash
   # Verify .env.local exists
   ls -la .env.local
   
   # Check if variables are loaded
   console.log(process.env.MONGODB_URI)
   ```

### Debug Mode

Add to `.env.local`:
```env
DEBUG=mongoose:*
NODE_ENV=development
```

## 📈 Production Deployment

### Environment Variables
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/neurodivergence-app
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

### Security Considerations
- Use strong MongoDB passwords
- Enable MongoDB authentication
- Use environment variables for secrets
- Enable CORS if needed
- Set up proper indexes

## 📊 Data Analytics

The backend provides comprehensive analytics:

- **User Demographics**: Age, location distribution
- **Game Performance**: Scores, completion rates
- **Risk Assessment**: Risk level distribution
- **Behavioral Patterns**: Eye contact, emotions, gestures
- **Geographic Analysis**: Place-based insights
- **Trend Analysis**: Time-based patterns

## 🔐 Data Privacy

- User data is anonymized where possible
- No personal information beyond name, age, place
- Data stored securely in MongoDB
- Optional email field for future features
- GDPR compliant data handling

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Review MongoDB logs
3. Check browser console for errors
4. Verify environment configuration

---

**Happy Coding! 🚀**
