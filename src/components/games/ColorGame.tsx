"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import type { User, GameResult } from "@/types"

interface ColorGameProps {
  user: User
  onGameComplete: (result: GameResult) => void
}

const colors = [
  { name: "Red", value: "#EF4444", bgClass: "bg-red-400" },
  { name: "Blue", value: "#3B82F6", bgClass: "bg-blue-400" },
  { name: "Green", value: "#10B981", bgClass: "bg-green-400" },
  { name: "Yellow", value: "#F59E0B", bgClass: "bg-yellow-400" },
  { name: "Purple", value: "#8B5CF6", bgClass: "bg-purple-400" },
  { name: "Pink", value: "#EC4899", bgClass: "bg-pink-400" },
]

export default function ColorGame({ user, onGameComplete }: ColorGameProps) {
  const [currentColor, setCurrentColor] = useState(colors[0])
  const [score, setScore] = useState(0)
  const [round, setRound] = useState(1)
  const [gameStarted, setGameStarted] = useState(false)
  const [selectedColor, setSelectedColor] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string>("")
  const [startTime, setStartTime] = useState<number>(0)
  const [confetti, setConfetti] = useState<Array<{ id: number; x: number; y: number; rotation: number }>>([])
  const [bgPulse, setBgPulse] = useState(false)

  const totalRounds = 6

  useEffect(() => {
    if (gameStarted && round <= totalRounds) {
      // Speak the color name
      if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance(`Find the ${currentColor.name} color!`)
        utterance.rate = 0.8
        utterance.pitch = 1.1
        speechSynthesis.speak(utterance)
      }
    }
  }, [currentColor, gameStarted, round])

  const startGame = () => {
    setGameStarted(true)
    setStartTime(Date.now())
    setCurrentColor(colors[Math.floor(Math.random() * colors.length)])
  }

  const handleColorSelect = (color: (typeof colors)[0]) => {
    setSelectedColor(color.name)

    if (color.name === currentColor.name) {
      setScore((prev) => prev + 1)
      setFeedback("Great job! 🎉")

      // Background pulse to the current color
      setBgPulse(true)
      setTimeout(() => setBgPulse(false), 600)

      // Positive feedback sound
      if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance("Excellent!")
        utterance.rate = 1.2
        utterance.pitch = 1.3
        speechSynthesis.speak(utterance)
      }

      // Launch simple confetti burst
      const pieces = Array.from({ length: 24 }).map((_, i) => ({
        id: Date.now() + i,
        x: Math.random() * 100,
        y: -10 - Math.random() * 20,
        rotation: Math.random() * 360,
      }))
      setConfetti((prev) => [...prev, ...pieces])
      // Clear confetti after animation
      setTimeout(() => {
        setConfetti((prev) => prev.filter((p) => p.id < Date.now() - 100))
      }, 1800)
    } else {
      setFeedback("Try again! 😊")
    }

    setTimeout(() => {
      if (round < totalRounds) {
        setRound((prev) => prev + 1)
        setCurrentColor(colors[Math.floor(Math.random() * colors.length)])
        setSelectedColor(null)
        setFeedback("")
      } else {
        // Game completed
        const duration = Date.now() - startTime
        const result: GameResult = {
          gameType: "color",
          score: (score / totalRounds) * 100,
          behaviorMetrics: {
            eyeContact: 0.7, // Mock data - would come from webcam analysis
            emotionalResponse: score > totalRounds / 2 ? 0.8 : 0.5,
            motorSkills: 0.8,
            attention: duration < 60000 ? 0.9 : 0.6,
          },
          duration,
        }
        onGameComplete(result)
      }
    }, 1500)
  }

  if (!gameStarted) {
    return (
      <div className="text-center max-w-2xl mx-auto">
        <div className="mb-8">
          <div className="w-24 h-24 mx-auto mb-4 bg-gradient-to-br from-red-400 via-yellow-400 to-blue-400 rounded-full animate-pulse"></div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Color Matching Game</h2>
          <p className="text-lg text-gray-600 mb-6">
            Listen carefully and click on the color I ask for! Let's see how well you know your colors.
          </p>
        </div>

        <Button
          onClick={startGame}
          className="bg-gradient-to-r from-red-400 to-pink-500 hover:from-red-500 hover:to-pink-600 text-white px-8 py-4 rounded-full text-xl font-bold"
        >
          Start Color Game! 🎨
        </Button>
      </div>
    )
  }

  return (
    <div
      className={`text-center max-w-4xl mx-auto relative overflow-hidden rounded-2xl p-2`}
      style={{
        background: gameStarted
          ? `radial-gradient(1200px 1200px at 50% -200px, ${currentColor.value}22, transparent 60%)`
          : undefined,
      }}
    >
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <span className="text-lg font-semibold text-gray-600">
            Round {round} of {totalRounds}
          </span>
          <span className="text-lg font-semibold text-gray-600">
            Score: {score}/{totalRounds}
          </span>
        </div>

        <h2
          className={`text-3xl font-bold text-gray-800 mb-2 transition-transform duration-300 ${
            bgPulse ? "scale-110" : "scale-100"
          }`}
        >
          Find the {currentColor.name} color!
        </h2>

        {feedback && <p className="text-2xl font-bold text-green-600 animate-bounce">{feedback}</p>}
      </div>

      <div className="grid grid-cols-3 gap-6 max-w-lg mx-auto">
        {colors.map((color) => (
          <button
            key={color.name}
            onClick={() => handleColorSelect(color)}
            disabled={selectedColor !== null}
            className={`
              w-24 h-24 rounded-full border-4 border-white shadow-lg transform transition-all duration-200
              ${color.bgClass}
              ${selectedColor === color.name ? "scale-110 ring-4 ring-yellow-400" : "hover:scale-105"}
              ${selectedColor && selectedColor !== color.name ? "opacity-50" : ""}
              disabled:cursor-not-allowed
            `}
          >
            <span className="sr-only">{color.name}</span>
          </button>
        ))}
      </div>

      {/* Simple Confetti Layer */}
      {confetti.map((piece) => (
        <div
          key={piece.id}
          className="pointer-events-none absolute w-2 h-3 rounded-sm opacity-90"
          style={{
            left: `${piece.x}%`,
            top: `${piece.y}%`,
            background:
              Math.random() > 0.5
                ? `linear-gradient(135deg, ${currentColor.value}, #ffffff)`
                : `linear-gradient(135deg, #ffffff, ${currentColor.value})`,
            transform: `rotate(${piece.rotation}deg)`,
            animation: `fall ${1.6 + Math.random() * 0.5}s ease-out forwards`,
          }}
        />
      ))}

      {/* Local keyframes for confetti */}
      <style jsx>{`
        @keyframes fall {
          0% { transform: translateY(0) rotate(0deg); opacity: 1; }
          70% { opacity: 1; }
          100% { transform: translateY(120vh) rotate(720deg); opacity: 0; }
        }
      `}</style>
    </div>
  )
}
