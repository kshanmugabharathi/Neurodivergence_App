// API utility functions for frontend to backend communication

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// User API functions
export const userApi = {
  // Create or find user
  async createUser(userData: { name: string; age: number; place: string; email?: string }): Promise<ApiResponse> {
    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create user')
      }

      return {
        success: true,
        data,
        message: data.message
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Search users
  async searchUsers(params: { name?: string; place?: string; age?: number }): Promise<ApiResponse> {
    try {
      const searchParams = new URLSearchParams()
      if (params.name) searchParams.append('name', params.name)
      if (params.place) searchParams.append('place', params.place)
      if (params.age) searchParams.append('age', params.age.toString())

      const response = await fetch(`/api/users?${searchParams.toString()}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch users')
      }

      return {
        success: true,
        data
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }
}

// Session API functions
export const sessionApi = {
  // Save session data
  async saveSession(sessionData: {
    user: { name: string; age: number; place: string }
    games: any[]
    behaviorMetrics: any
    overallScore: number
    riskLevel: string
    recommendations: string[]
    sessionDuration?: number
    deviceInfo?: any
    mediaPipeStats?: any
  }): Promise<ApiResponse> {
    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(sessionData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to save session')
      }

      return {
        success: true,
        data,
        message: data.message
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  },

  // Get sessions
  async getSessions(params: {
    userId?: string
    place?: string
    riskLevel?: string
    limit?: number
    page?: number
  }): Promise<ApiResponse> {
    try {
      const searchParams = new URLSearchParams()
      if (params.userId) searchParams.append('userId', params.userId)
      if (params.place) searchParams.append('place', params.place)
      if (params.riskLevel) searchParams.append('riskLevel', params.riskLevel)
      if (params.limit) searchParams.append('limit', params.limit.toString())
      if (params.page) searchParams.append('page', params.page.toString())

      const response = await fetch(`/api/sessions?${searchParams.toString()}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch sessions')
      }

      return {
        success: true,
        data
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }
}

// Analytics API functions
export const analyticsApi = {
  // Get analytics data
  async getAnalytics(params: { place?: string; timeRange?: string }): Promise<ApiResponse> {
    try {
      const searchParams = new URLSearchParams()
      if (params.place) searchParams.append('place', params.place)
      if (params.timeRange) searchParams.append('timeRange', params.timeRange)

      const response = await fetch(`/api/analytics?${searchParams.toString()}`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch analytics')
      }

      return {
        success: true,
        data
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }
}

// Device info utility
export const getDeviceInfo = () => {
  return {
    userAgent: navigator.userAgent,
    screenResolution: `${screen.width}x${screen.height}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  }
}

// MediaPipe stats utility
export const calculateMediaPipeStats = (behaviorMetrics: any) => {
  const eyeContact = behaviorMetrics.eyeContact || []
  const emotions = behaviorMetrics.emotions || []
  const gestures = behaviorMetrics.gestures || []

  return {
    faceDetectionRate: eyeContact.length > 0 ? eyeContact.filter((score: number) => score > 0.5).length / eyeContact.length : 0,
    handDetectionRate: gestures.length > 0 ? gestures.filter((gesture: string) => gesture !== 'still').length / gestures.length : 0,
    averageEyeContact: eyeContact.length > 0 ? eyeContact.reduce((sum: number, score: number) => sum + score, 0) / eyeContact.length : 0,
    emotionVariety: new Set(emotions).size
  }
}
