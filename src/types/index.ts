export interface User {
  name: string
  age: number
  place: string
  id: string
}

export interface GameResult {
  gameType: "color" | "gesture" | "spinning" | "attention"
  score: number
  behaviorMetrics: {
    eyeContact: number
    emotionalResponse: number
    motorSkills: number
    attention: number
  }
  duration: number
}

export interface SessionData {
  user: User
  games: GameResult[]
  overallScore: number
  riskLevel: "Low" | "Moderate" | "High"
  recommendations: string[]
  timestamp: Date
}

export interface BehaviorMetrics {
  eyeContact: number[]
  emotions: string[]
  gestures: string[]
  attentionSpan: number[]
}
