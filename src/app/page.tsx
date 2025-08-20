"use client"

import { useState, useEffect } from "react"
import HomePage from "@/components/HomePage"
import LoginPage from "@/components/LoginPage"
import GameSession from "@/components/GameSession"
import ReportPage from "@/components/ReportPage"
import type { User, SessionData } from "@/types"

export default function App() {
  const [currentPage, setCurrentPage] = useState<"login" | "home" | "session" | "report">("login")
  const [user, setUser] = useState<User | null>(null)
  const [sessionData, setSessionData] = useState<SessionData | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check for saved user on app load
    const savedUser = localStorage.getItem("neuro-user")
    if (savedUser) {
      try {
        const userData = JSON.parse(savedUser)
        setUser(userData)
        setCurrentPage("home")
      } catch (error) {
        console.error("Error parsing saved user:", error)
        localStorage.removeItem("neuro-user")
      }
    }
    setIsLoading(false)
  }, [])

  const handleLogin = (userData: User) => {
    setUser(userData)
    localStorage.setItem("neuro-user", JSON.stringify(userData))
    setCurrentPage("home")
  }

  const handleStartSession = async () => {
    setCurrentPage("session")
  }

  const handleSessionComplete = (data: SessionData) => {
    setSessionData(data)
    setCurrentPage("report")
  }

  const handleRestart = () => {
    setSessionData(null)
    setCurrentPage("home")
  }

  const handleLogout = () => {
    setUser(null)
    setSessionData(null)
    localStorage.removeItem("neuro-user")
    localStorage.removeItem("neuro-sessions")
    setCurrentPage("login")
  }

  // Show loading screen while checking for saved user
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-100 via-blue-100 to-pink-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Loading NeuroPredictor...</h2>
          <p className="text-gray-600">Connecting to secure database</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-100 via-blue-100 to-pink-100">
      {currentPage === "login" && <LoginPage onLogin={handleLogin} />}
      {currentPage === "home" && user && (
        <HomePage user={user} onStartSession={handleStartSession} onLogout={handleLogout} />
      )}
      {currentPage === "session" && user && <GameSession user={user} onSessionComplete={handleSessionComplete} />}
      {currentPage === "report" && sessionData && <ReportPage sessionData={sessionData} onRestart={handleRestart} />}
    </div>
  )
}
