"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import type { User, GameResult } from "@/types"

interface AttentionGameProps {
  user: User
  onGameComplete: (result: GameResult) => void
}

export default function AttentionGame({ user, onGameComplete }: AttentionGameProps) {
  const [gameStarted, setGameStarted] = useState(false)
  const [score, setScore] = useState(0)
  const [round, setRound] = useState(1)
  const [stars, setStars] = useState<Array<{ id: number; x: number; y: number; isTarget: boolean }>>([])
  const [feedback, setFeedback] = useState<string>("")
  const [startTime, setStartTime] = useState<number>(0)
  const [roundStartTime, setRoundStartTime] = useState<number>(0)

  const totalRounds = 5

  useEffect(() => {
    if (gameStarted && round <= totalRounds) {
      generateStars()
      setRoundStartTime(Date.now())

      if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance("Find the golden star!")
        utterance.rate = 0.8
        utterance.pitch = 1.1
        speechSynthesis.speak(utterance)
      }
    }
  }, [round, gameStarted])

  const generateStars = () => {
    const newStars = []
    const targetIndex = Math.floor(Math.random() * 8)

    for (let i = 0; i < 8; i++) {
      newStars.push({
        id: i,
        x: Math.random() * 80 + 10, // 10% to 90% of container width
        y: Math.random() * 70 + 15, // 15% to 85% of container height
        isTarget: i === targetIndex,
      })
    }

    setStars(newStars)
  }

  const startGame = () => {
    setGameStarted(true)
    setStartTime(Date.now())
  }

  const handleStarClick = (star: (typeof stars)[0]) => {
    const reactionTime = Date.now() - roundStartTime

    if (star.isTarget) {
      setScore((prev) => prev + 1)
      setFeedback("Excellent! You found it! ⭐")

      if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance("Great job!")
        utterance.rate = 1.2
        utterance.pitch = 1.3
        speechSynthesis.speak(utterance)
      }
    } else {
      setFeedback("Not quite! Try to find the golden star! 😊")
    }

    setTimeout(() => {
      if (round < totalRounds) {
        setRound((prev) => prev + 1)
        setFeedback("")
      } else {
        // Game completed
        const duration = Date.now() - startTime
        const result: GameResult = {
          gameType: "attention",
          score: (score / totalRounds) * 100,
          behaviorMetrics: {
            eyeContact: 0.8,
            emotionalResponse: 0.7,
            motorSkills: 0.8,
            attention: score > totalRounds / 2 ? 0.9 : 0.5,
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
          <div className="text-8xl mb-4 animate-pulse">⭐</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Find the Golden Star</h2>
          <p className="text-lg text-gray-600 mb-6">
            Look carefully and click on the special golden star among all the silver ones!
          </p>
        </div>

        <Button
          onClick={startGame}
          className="bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-white px-8 py-4 rounded-full text-xl font-bold"
        >
          Start Star Hunt! ⭐
        </Button>
      </div>
    )
  }

  return (
    <div className="text-center max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <span className="text-lg font-semibold text-gray-600">
            Round {round} of {totalRounds}
          </span>
          <span className="text-lg font-semibold text-gray-600">
            Score: {score}/{totalRounds}
          </span>
        </div>

        <h2 className="text-2xl font-bold text-gray-800 mb-4">Find the Golden Star! ⭐</h2>

        {feedback && <p className="text-2xl font-bold text-green-600 animate-bounce mb-4">{feedback}</p>}
      </div>

      <div className="relative bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl h-96 mx-auto border-4 border-white shadow-lg overflow-hidden">
        {stars.map((star) => (
          <button
            key={star.id}
            onClick={() => handleStarClick(star)}
            className={`absolute text-4xl transform -translate-x-1/2 -translate-y-1/2 transition-all duration-200 hover:scale-125 ${
              star.isTarget ? "animate-pulse" : ""
            }`}
            style={{ left: `${star.x}%`, top: `${star.y}%` }}
          >
            {star.isTarget ? "⭐" : "✦"}
          </button>
        ))}
      </div>
    </div>
  )
}
