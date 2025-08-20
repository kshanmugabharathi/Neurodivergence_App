"use client"

import { useState } from "react"
import type { User, GameResult, SessionData, BehaviorMetrics } from "@/types"
import ColorGame from "./games/ColorGame"
import GestureGame from "./games/GestureGame"
import SpinningGame from "./games/SpinningGame"
import AttentionGame from "./games/AttentionGame"
import MediaPipeDetector from "./MediaPipeDetector"
import { calculateOverallScore, generateRecommendations } from "@/utils/scoringLogic"
import { sessionApi, getDeviceInfo, calculateMediaPipeStats } from "@/lib/api"

interface GameSessionProps {
  user: User
  onSessionComplete: (data: SessionData) => void
}

const games = [
  { id: "color", name: "Color Matching", component: ColorGame, icon: "🎨" },
  { id: "gesture", name: "Copy My Moves", component: GestureGame, icon: "👋" },
  { id: "spinning", name: "Spinning Wheel", component: SpinningGame, icon: "🌀" },
  { id: "attention", name: "Find the Star", component: AttentionGame, icon: "⭐" },
]

export default function GameSession({ user, onSessionComplete }: GameSessionProps) {
  const [currentGameIndex, setCurrentGameIndex] = useState(0)
  const [gameResults, setGameResults] = useState<GameResult[]>([])
  const [behaviorMetrics, setBehaviorMetrics] = useState<BehaviorMetrics>({
    eyeContact: [],
    emotions: [],
    gestures: [],
    attentionSpan: [],
  })
  const [isLoading, setIsLoading] = useState(false)
  const [sessionStartTime] = useState(Date.now())

  const currentGame = games[currentGameIndex]
  const CurrentGameComponent = currentGame.component

  const handleGameComplete = (result: GameResult) => {
    setGameResults((prev) => [...prev, result])

    if (currentGameIndex < games.length - 1) {
      setCurrentGameIndex((prev) => prev + 1)
    } else {
      // All games completed, generate report
      completeSession([...gameResults, result])
    }
  }

  const completeSession = async (allResults: GameResult[]) => {
    setIsLoading(true)

    try {
      // Calculate risk score (higher = more risk indicators)
      const overallScore = calculateOverallScore(allResults, behaviorMetrics)
      const riskLevel = overallScore <= 3 ? "Low" : overallScore <= 6 ? "Moderate" : "High"
      const recommendations = generateRecommendations(overallScore, allResults, behaviorMetrics)

      const sessionDuration = Date.now() - sessionStartTime
      const deviceInfo = getDeviceInfo()
      const mediaPipeStats = calculateMediaPipeStats(behaviorMetrics)

      const sessionData: SessionData = {
        user,
        games: allResults,
        overallScore,
        riskLevel,
        recommendations,
        timestamp: new Date(),
      }

      // Save to backend database
      const response = await sessionApi.saveSession({
        user: {
          name: user.name,
          age: user.age,
          place: user.place
        },
        games: allResults.map(game => ({
          gameId: game.gameId,
          gameName: game.gameName,
          score: game.score,
          timeSpent: game.timeSpent || 0,
          attempts: game.attempts || 0,
          completed: game.completed !== false,
          details: game.details || {}
        })),
        behaviorMetrics,
        overallScore,
        riskLevel,
        recommendations,
        sessionDuration,
        deviceInfo,
        mediaPipeStats
      })

      if (response.success) {
        console.log("✅ Session saved to database:", response.message)
        
        // Also save to localStorage for backup
        const savedSessions = JSON.parse(localStorage.getItem("neuro-sessions") || "[]")
        savedSessions.push(sessionData)
        localStorage.setItem("neuro-sessions", JSON.stringify(savedSessions))
      } else {
        console.error("❌ Failed to save session:", response.error)
        // Still save to localStorage as backup
        const savedSessions = JSON.parse(localStorage.getItem("neuro-sessions") || "[]")
        savedSessions.push(sessionData)
        localStorage.setItem("neuro-sessions", JSON.stringify(savedSessions))
      }

      // Show completion screen
      setTimeout(() => {
        setIsLoading(false)
        onSessionComplete(sessionData)
      }, 2000)

    } catch (error) {
      console.error("Session completion error:", error)
      
      // Fallback: save to localStorage only
      const overallScore = calculateOverallScore(allResults, behaviorMetrics)
      const riskLevel = overallScore <= 3 ? "Low" : overallScore <= 6 ? "Moderate" : "High"
      const recommendations = generateRecommendations(overallScore, allResults, behaviorMetrics)

      const sessionData: SessionData = {
        user,
        games: allResults,
        overallScore,
        riskLevel,
        recommendations,
        timestamp: new Date(),
      }

      const savedSessions = JSON.parse(localStorage.getItem("neuro-sessions") || "[]")
      savedSessions.push(sessionData)
      localStorage.setItem("neuro-sessions", JSON.stringify(savedSessions))

      setTimeout(() => {
        setIsLoading(false)
        onSessionComplete(sessionData)
      }, 2000)
    }
  }

  const handleBehaviorUpdate = (metrics: Partial<BehaviorMetrics>) => {
    setBehaviorMetrics((prev) => ({
      eyeContact: [...prev.eyeContact, ...(metrics.eyeContact || [])].slice(-100),
      emotions: [...prev.emotions, ...(metrics.emotions || [])].slice(-100),
      gestures: [...prev.gestures, ...(metrics.gestures || [])].slice(-100),
      attentionSpan: [...prev.attentionSpan, ...(metrics.attentionSpan || [])].slice(-100),
    }))
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-20 h-20 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Processing Detection Data...</h2>
          <p className="text-gray-600">Analyzing facial expressions, movements, and behavioral patterns! ✅</p>
          <div className="mt-4 text-sm text-gray-500">
            <p>💾 Saving session data to secure database...</p>
            <p>📊 Generating comprehensive analysis...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative">
      {/* Real-time MediaPipe Detection Monitor */}
      <MediaPipeDetector onBehaviorUpdate={handleBehaviorUpdate} />

      {/* Progress Bar */}
      <div className="bg-white shadow-sm p-4">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-bold text-gray-800">
              Game {currentGameIndex + 1} of {games.length}
            </h2>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                {Math.round(((currentGameIndex + 1) / games.length) * 100)}% Complete
              </span>
              <div className="flex items-center space-x-2 text-xs">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                <span className="text-green-600 font-medium">🎯 Enhanced Detection</span>
              </div>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-gradient-to-r from-purple-500 to-pink-500 h-3 rounded-full transition-all duration-500"
              style={{ width: `${((currentGameIndex + 1) / games.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Real-time Analysis Display */}
      <div className="bg-gradient-to-r from-green-50 to-blue-50 p-4">
        <div className="max-w-4xl mx-auto">
          <h3 className="text-center text-sm font-semibold text-gray-700 mb-3">
            🎯 Enhanced Facial Feature Detection (Individual Component Tracking)
          </h3>
          <div className="grid grid-cols-4 gap-4 text-center">
            <div className="bg-white rounded-lg p-3 shadow-sm border-l-4 border-blue-500">
              <div className="text-sm text-gray-600 mb-1">Eye Contact</div>
              <div className="text-xl font-bold text-blue-600">
                {behaviorMetrics.eyeContact.length > 0
                  ? Math.round(
                      (behaviorMetrics.eyeContact.reduce((a, b) => a + b, 0) / behaviorMetrics.eyeContact.length) * 100,
                    )
                  : 0}
                %
              </div>
              <div className="text-xs text-gray-500">
                {behaviorMetrics.eyeContact.length > 0 ? "✅ Tracking" : "🔍 Detecting..."}
              </div>
            </div>
            <div className="bg-white rounded-lg p-3 shadow-sm border-l-4 border-green-500">
              <div className="text-sm text-gray-600 mb-1">Emotions</div>
              <div className="text-xl font-bold text-green-600">{new Set(behaviorMetrics.emotions).size}</div>
              <div className="text-xs text-gray-500 capitalize">
                {behaviorMetrics.emotions.length > 0
                  ? `😊 ${behaviorMetrics.emotions[behaviorMetrics.emotions.length - 1]}`
                  : "🔍 Analyzing..."}
              </div>
            </div>
            <div className="bg-white rounded-lg p-3 shadow-sm border-l-4 border-purple-500">
              <div className="text-sm text-gray-600 mb-1">Movements</div>
              <div className="text-xl font-bold text-purple-600">{new Set(behaviorMetrics.gestures).size}</div>
              <div className="text-xs text-gray-500 capitalize">
                {behaviorMetrics.gestures.length > 0
                  ? `👋 ${behaviorMetrics.gestures[behaviorMetrics.gestures.length - 1]}`
                  : "🔍 Detecting..."}
              </div>
            </div>
            <div className="bg-white rounded-lg p-3 shadow-sm border-l-4 border-orange-500">
              <div className="text-sm text-gray-600 mb-1">Attention</div>
              <div className="text-xl font-bold text-orange-600">
                {behaviorMetrics.attentionSpan.length > 0
                  ? Math.round(
                      behaviorMetrics.attentionSpan.reduce((a, b) => a + b, 0) / behaviorMetrics.attentionSpan.length,
                    )
                  : 0}
                s
              </div>
              <div className="text-xs text-gray-500">
                {behaviorMetrics.attentionSpan.length > 0 ? "⏱️ Measuring" : "🔍 Starting..."}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Game Content */}
      <div className="p-8">
        <div className="max-w-4xl mx-auto text-center mb-8">
          <div className="text-6xl mb-4">{currentGame.icon}</div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">{currentGame.name}</h1>
          <p className="text-gray-600">Pure browser detection analyzing your behavior patterns</p>
        </div>

        <CurrentGameComponent user={user} onGameComplete={handleGameComplete} />
      </div>
    </div>
  )
}
