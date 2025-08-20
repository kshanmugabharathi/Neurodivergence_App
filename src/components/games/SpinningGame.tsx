"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import type { User, GameResult } from "@/types"

interface SpinningGameProps {
  user: User
  onGameComplete: (result: GameResult) => void
}

export default function SpinningGame({ user, onGameComplete }: SpinningGameProps) {
  const [gamePhase, setGamePhase] = useState<"intro" | "ready" | "spinning" | "stopped" | "feedback" | "complete">(
    "intro",
  )
  const [score, setScore] = useState(0)
  const [round, setRound] = useState(1)
  const [currentSymbol, setCurrentSymbol] = useState("🌟")
  const [targetSymbol, setTargetSymbol] = useState("⭐")
  const [feedback, setFeedback] = useState<string>("")
  const [startTime, setStartTime] = useState<number>(0)
  const [countdown, setCountdown] = useState(3)

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const symbols = ["🌟", "🎈", "🦋", "🌺", "🎪", "🎭"]
  const totalRounds = 4

  // Clear all timers
  const clearTimers = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current)
      countdownIntervalRef.current = null
    }
  }

  useEffect(() => {
    return clearTimers
  }, [])

  // Handle game phases
  useEffect(() => {
    clearTimers()

    switch (gamePhase) {
      case "ready":
        handleReadyPhase()
        break
      case "spinning":
        handleSpinningPhase()
        break
      case "feedback":
        handleFeedbackPhase()
        break
      case "complete":
        handleGameComplete()
        break
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gamePhase, round])

  const startGame = () => {
    setStartTime(Date.now())
    setGamePhase("ready")
  }

  const handleReadyPhase = () => {
    // Set target for this round - always use star as mentioned in instructions
    setTargetSymbol("⭐")
    setCurrentSymbol(symbols[0])
    setFeedback("")

    // Voice instruction
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(`Round ${round}! Stop the wheel when you see the star!`)
      utterance.rate = 0.8
      speechSynthesis.speak(utterance)
    }

    // Countdown before spinning
    setCountdown(3)
    countdownIntervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current)
            countdownIntervalRef.current = null
          }
          setGamePhase("spinning")
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  const handleSpinningPhase = () => {
    let symbolIndex = 0

    // Start spinning - include the star symbol in rotation
    const spinningSymbols = [...symbols, "⭐"]
    intervalRef.current = setInterval(() => {
      setCurrentSymbol(spinningSymbols[symbolIndex])
      symbolIndex = (symbolIndex + 1) % spinningSymbols.length
    }, 200)

    // Auto-stop after 6 seconds
    timeoutRef.current = setTimeout(() => {
      handleStopSpin(true)
    }, 6000)
  }

  const handleStopSpin = (autoStop = false) => {
    if (gamePhase !== "spinning") return

    clearTimers()
    setGamePhase("stopped")

    // Check if correct
    const isCorrect = currentSymbol === targetSymbol

    if (isCorrect) {
      setScore((prev) => prev + 1)
      setFeedback("🎉 Perfect! You got it!")

      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance("Excellent!")
        speechSynthesis.speak(utterance)
      }
    } else {
      setFeedback(autoStop ? "⏰ Time's up! Good try!" : "😊 Good try! Let's try again!")
    }

    setGamePhase("feedback")
  }

  const handleFeedbackPhase = () => {
    timeoutRef.current = setTimeout(() => {
      if (round < totalRounds) {
        setRound((prev) => prev + 1)
        setGamePhase("ready")
      } else {
        setGamePhase("complete")
      }
    }, 2000)
  }

  const handleGameComplete = () => {
    const duration = Date.now() - startTime
    const result: GameResult = {
      gameType: "spinning",
      score: (score / totalRounds) * 100,
      behaviorMetrics: {
        eyeContact: 0.7,
        emotionalResponse: 0.8,
        motorSkills: 0.7,
        attention: score > totalRounds / 2 ? 0.9 : 0.6,
      },
      duration,
    }

    clearTimers()
    onGameComplete(result)
  }

  // Render based on phase
  if (gamePhase === "intro") {
    return (
      <div className="text-center max-w-2xl mx-auto">
        <div className="mb-8">
          <div className="w-32 h-32 mx-auto mb-4 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-6xl animate-spin">
            🌀
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Spinning Wheel Game</h2>
          <p className="text-lg text-gray-600 mb-6">
            Watch the spinning wheel and click STOP when you see the ⭐ star!
          </p>
        </div>

        <Button
          onClick={startGame}
          className="bg-gradient-to-r from-purple-400 to-pink-500 hover:from-purple-500 hover:to-pink-600 text-white px-8 py-4 rounded-full text-xl font-bold"
        >
          Start Spinning! 🌀
        </Button>
      </div>
    )
  }

  return (
    <div className="text-center max-w-4xl mx-auto">
      {/* Progress */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-lg font-semibold text-gray-600">
            Round {round} of {totalRounds}
          </span>
          <span className="text-lg font-semibold text-gray-600">
            Score: {score}/{totalRounds}
          </span>
        </div>
      </div>

      {/* Instructions */}
      <div className="mb-6">
        {gamePhase === "ready" && countdown > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Stop when you see: ⭐</h2>
            <div className="text-6xl font-bold text-blue-600 animate-bounce">{countdown}</div>
          </div>
        )}

        {gamePhase === "spinning" && <h2 className="text-2xl font-bold text-gray-800 mb-4">Stop when you see: ⭐</h2>}
      </div>

      {/* Spinning Wheel */}
      <div className="mb-8">
        <div className="bg-white rounded-full w-48 h-48 mx-auto mb-6 flex items-center justify-center shadow-2xl border-8 border-gray-200">
          <div className="text-8xl">{currentSymbol}</div>
        </div>

        {feedback && <p className="text-2xl font-bold text-green-600 animate-bounce mb-4">{feedback}</p>}
      </div>

      {/* Stop Button */}
      <div>
        <Button
          onClick={() => handleStopSpin(false)}
          disabled={gamePhase !== "spinning"}
          className={`px-8 py-4 rounded-full text-xl font-bold ${
            gamePhase === "spinning"
              ? "bg-gradient-to-r from-red-400 to-orange-500 hover:from-red-500 hover:to-orange-600 text-white animate-pulse"
              : "bg-gray-300 text-gray-500 cursor-not-allowed"
          }`}
        >
          {gamePhase === "spinning" ? "STOP! 🛑" : "Get Ready..."}
        </Button>
      </div>
    </div>
  )
}