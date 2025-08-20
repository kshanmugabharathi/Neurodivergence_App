"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import type { User, GameResult } from "@/types"

interface GestureGameProps {
  user: User
  onGameComplete: (result: GameResult) => void
}

const gestures = [
  { name: "Wave Hello", emoji: "👋", instruction: "Wave your hand like this!" },
  { name: "Thumbs Up", emoji: "👍", instruction: "Give me a thumbs up!" },
  { name: "Point Up", emoji: "☝️", instruction: "Point up to the sky!" },
  { name: "Clap Hands", emoji: "👏", instruction: "Clap your hands!" },
  { name: "Touch Nose", emoji: "👃", instruction: "Touch your nose!" },
]

export default function GestureGame({ user, onGameComplete }: GestureGameProps) {
  const [currentGesture, setCurrentGesture] = useState(gestures[0])
  const [score, setScore] = useState(0)
  const [round, setRound] = useState(1)
  const [gameStarted, setGameStarted] = useState(false)
  const [isDetecting, setIsDetecting] = useState(false)
  const [feedback, setFeedback] = useState<string>("")
  const [startTime, setStartTime] = useState<number>(0)
  const [countdown, setCountdown] = useState<number>(0)
  const lastResultsRef = useRef<any>(null)
  const detectionActiveRef = useRef<boolean>(false)
  const successStreakRef = useRef<number>(0)
  const spokenRoundRef = useRef<number | null>(null)
  const wristXHistoryRef = useRef<number[]>([])
  const palmSizeRef = useRef<number>(0.1)
  const lastGestureRef = useRef<string>("")
  const resultCommittedRef = useRef<boolean>(false)
  const evalIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const detectionStartTsRef = useRef<number | null>(null)
  const debugInfoRef = useRef<string>("")

  const totalRounds = 5

  useEffect(() => {
    if (gameStarted && round <= totalRounds) {
      // Speak the instruction
      if (spokenRoundRef.current !== round) {
        spokenRoundRef.current = round
        if ("speechSynthesis" in window) {
          try { speechSynthesis.cancel() } catch {}
          const utterance = new SpeechSynthesisUtterance(currentGesture.instruction)
          utterance.rate = 0.8
          utterance.pitch = 1.1
          speechSynthesis.speak(utterance)
        }
      }

      // Listen for MediaPipe result events during this round
      const onResults = (e: Event) => {
        const custom = e as CustomEvent
        lastResultsRef.current = custom.detail

        // Maintain simple motion history normalized to hand size
        try {
          const right = lastResultsRef.current?.rightHandLandmarks
          const left = lastResultsRef.current?.leftHandLandmarks
          const hand = right || left
          if (hand && Array.isArray(hand)) {
            const wrist = hand[0]
            const indexMcp = hand[5]
            const pinkyMcp = hand[17]
            if (wrist && indexMcp && pinkyMcp) {
              const palmSize = Math.hypot(indexMcp.x - pinkyMcp.x, indexMcp.y - pinkyMcp.y)
              palmSizeRef.current = Math.max(0.05, Math.min(0.25, palmSize || 0.1))
              wristXHistoryRef.current.push(wrist.x)
              if (wristXHistoryRef.current.length > 20) wristXHistoryRef.current.shift()
            }
          }
        } catch {}
      }
      window.addEventListener("mediapipe:results", onResults as EventListener)

      // Start detection countdown
      setCountdown(3)
      countdownIntervalRef.current && clearInterval(countdownIntervalRef.current)
      const countdownInterval = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownInterval)
            setIsDetecting(true)
            detectionActiveRef.current = true
            successStreakRef.current = 0
            resultCommittedRef.current = false

            // Evaluate up to 4 seconds with real landmarks, require a short streak
            const detectionWindowMs = 4000
            detectionStartTsRef.current = null
            evalIntervalRef.current && clearInterval(evalIntervalRef.current)
            const interval = setInterval(() => {
              if (!detectionActiveRef.current) return
              const now = Date.now()
              const { success: successFrame, partsAvailable, debug } = evaluateGesture(currentGesture.name, lastResultsRef.current)
              debugInfoRef.current = debug

              // Start timer only after required parts are visible
              if (partsAvailable && detectionStartTsRef.current === null) {
                detectionStartTsRef.current = now
              }

              if (successFrame) successStreakRef.current += 1
              else successStreakRef.current = Math.max(0, successStreakRef.current - 1)

              // Require ~2 consecutive successful frames (~240ms at 120ms interval)
              if (successStreakRef.current >= 2) {
                detectionActiveRef.current = false
                clearInterval(interval)
                window.removeEventListener("mediapipe:results", onResults as EventListener)
                handleGestureResult(true)
              } else if (detectionStartTsRef.current !== null && now - detectionStartTsRef.current > detectionWindowMs) {
                detectionActiveRef.current = false
                clearInterval(interval)
                window.removeEventListener("mediapipe:results", onResults as EventListener)
                handleGestureResult(false)
              }
            }, 100)
            evalIntervalRef.current = interval

            return 0
          }
          return prev - 1
        })
      }, 1000)
      countdownIntervalRef.current = countdownInterval

      return () => {
        detectionActiveRef.current = false
        evalIntervalRef.current && clearInterval(evalIntervalRef.current)
        countdownIntervalRef.current && clearInterval(countdownIntervalRef.current)
        window.removeEventListener("mediapipe:results", onResults as EventListener)
      }
    }
  }, [currentGesture, gameStarted, round])

  // Simple heuristics on MediaPipe landmarks
  const evaluateGesture = (
    gestureName: string,
    results: any,
  ): { success: boolean; partsAvailable: boolean; debug: string } => {
    if (!results) return { success: false, partsAvailable: false, debug: "No results" }
    const face = results.faceLandmarks
    const left = results.leftHandLandmarks
    const right = results.rightHandLandmarks
    const pose = results.poseLandmarks

    // Reset motion history when gesture changes
    if (lastGestureRef.current !== gestureName) {
      lastGestureRef.current = gestureName
      wristXHistoryRef.current = []
    }

    switch (gestureName) {
      case "Wave Hello": {
        // Look for lateral movement of right wrist vs prior frames: use visibility of fingers spread approximated by x variation
        const hand = right || left
        if (!hand) return { success: false, partsAvailable: false, debug: "No hand detected" }
        const wrist = hand[0]
        const index = hand[8]
        const pinky = hand[20]
        if (!wrist || !index || !pinky) return { success: false, partsAvailable: false, debug: "Missing hand landmarks" }
        const fingerSpread = Math.abs(index.x - pinky.x)
        const lateralRange =
          wristXHistoryRef.current.length > 4
            ? Math.max(...wristXHistoryRef.current) - Math.min(...wristXHistoryRef.current)
            : 0
        const palm = palmSizeRef.current
        const success = fingerSpread > palm * 0.4 && lateralRange > palm * 0.4
        return { 
          success, 
          partsAvailable: true, 
          debug: `Wave: spread=${fingerSpread.toFixed(3)}, lateral=${lateralRange.toFixed(3)}, palm=${palm.toFixed(3)}` 
        }
      }
      case "Thumbs Up": {
        const hand = right || left
        if (!hand) return { success: false, partsAvailable: false, debug: "No hand detected" }
        const thumbTip = hand[4]
        const indexMcp = hand[5]
        if (!thumbTip || !indexMcp) return { success: false, partsAvailable: false, debug: "Missing hand landmarks" }
        // Thumb above wrist vertically in image coords (y smaller is higher)
        const wrist = hand[0]
        const palm = palmSizeRef.current
        const thumbAbove = thumbTip.y < indexMcp.y - palm * 0.2 && thumbTip.y < wrist.y - palm * 0.2
        const thumbClose = Math.abs(thumbTip.x - indexMcp.x) < palm * 1.2
        const success = thumbAbove && thumbClose
        return {
          success,
          partsAvailable: true,
          debug: `Thumbs: above=${thumbAbove}, close=${thumbClose}, palm=${palm.toFixed(3)}`
        }
      }
      case "Point Up": {
        const hand = right || left
        if (!hand) return { success: false, partsAvailable: false, debug: "No hand detected" }
        const indexTip = hand[8]
        const middleTip = hand[12]
        const ringTip = hand[16]
        const pinkyTip = hand[20]
        const wrist = hand[0]
        if (!indexTip || !wrist) return { success: false, partsAvailable: false, debug: "Missing hand landmarks" }
        const palm = palmSizeRef.current
        const indexUp = indexTip.y < wrist.y - palm * 0.2
        const othersBelow = [middleTip, ringTip, pinkyTip].every((p) => !p || p.y > indexTip.y + palm * 0.1)
        const success = indexUp && othersBelow
        return { 
          success, 
          partsAvailable: true, 
          debug: `Point: up=${indexUp}, below=${othersBelow}, palm=${palm.toFixed(3)}` 
        }
      }
      case "Clap Hands": {
        let dist = Infinity
        if (left && right && left[0] && right[0]) {
          const leftWrist = left[0]
          const rightWrist = right[0]
          dist = Math.hypot(leftWrist.x - rightWrist.x, leftWrist.y - rightWrist.y)
        } else if (pose && pose[15] && pose[16]) {
          // Pose wrists fallback
          const lw = pose[15]
          const rw = pose[16]
          dist = Math.hypot(lw.x - rw.x, lw.y - rw.y)
        } else {
          return { success: false, partsAvailable: false, debug: "No hands/pose detected" }
        }
        // Normalize with average palm size when available
        const leftPalm = left && left[5] && left[17] ? Math.hypot(left[5].x - left[17].x, left[5].y - left[17].y) : palmSizeRef.current
        const rightPalm = right && right[5] && right[17] ? Math.hypot(right[5].x - right[17].x, right[5].y - right[17].y) : palmSizeRef.current
        const avgPalm = Math.max(0.05, (leftPalm + rightPalm) / 2)
        const success = dist < avgPalm * 1.5
        return { 
          success, 
          partsAvailable: true, 
          debug: `Clap: dist=${dist.toFixed(3)}, avgPalm=${avgPalm.toFixed(3)}` 
        }
      }
      case "Touch Nose": {
        const hand = right || left
        let dist = Infinity
        let noseX: number | null = null
        let noseY: number | null = null
        if (face && face[1]) {
          noseX = face[1].x
          noseY = face[1].y
        } else if (pose && pose[0]) {
          noseX = pose[0].x
          noseY = pose[0].y
        }
        if (hand && hand[8] && noseX !== null && noseY !== null) {
          dist = Math.hypot(hand[8].x - noseX, hand[8].y - noseY)
        } else if (pose && pose[16] && noseX !== null && noseY !== null) {
          // Fallback: right wrist to nose via pose
          dist = Math.hypot(pose[16].x - noseX, pose[16].y - noseY)
        } else {
          return { success: false, partsAvailable: false, debug: "No hand/face/pose detected" }
        }
        const palm = palmSizeRef.current
        const success = dist < Math.max(0.05, palm * 0.8)
        return { 
          success, 
          partsAvailable: true, 
          debug: `Touch: dist=${dist.toFixed(3)}, palm=${palm.toFixed(3)}` 
        }
      }
    }
    return { success: false, partsAvailable: false, debug: "Unknown gesture" }
  }

  const startGame = () => {
    setGameStarted(true)
    setStartTime(Date.now())
    setCurrentGesture(gestures[Math.floor(Math.random() * gestures.length)])
  }

  const handleGestureResult = (success: boolean) => {
    setIsDetecting(false)
    detectionActiveRef.current = false
    evalIntervalRef.current && clearInterval(evalIntervalRef.current)
    countdownIntervalRef.current && clearInterval(countdownIntervalRef.current)

    if (success) {
      setScore((prev) => prev + 1)
      setFeedback("Amazing! I saw you do it! 🎉")

      if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance("Perfect! You did it!")
        utterance.rate = 1.2
        utterance.pitch = 1.3
        speechSynthesis.speak(utterance)
      }
    } else {
      setFeedback("That's okay, let's try the next one! 😊")
    }

    setTimeout(() => {
      if (round < totalRounds) {
        setRound((prev) => prev + 1)
        setCurrentGesture(gestures[Math.floor(Math.random() * gestures.length)])
        setFeedback("")
        setCountdown(0)
      } else {
        // Game completed
        const duration = Date.now() - startTime
        const result: GameResult = {
          gameType: "gesture",
          score: (score / totalRounds) * 100,
          behaviorMetrics: {
            eyeContact: 0.6,
            emotionalResponse: score > totalRounds / 2 ? 0.8 : 0.6,
            motorSkills: 0.9,
            attention: 0.8,
          },
          duration,
        }
        if (!resultCommittedRef.current) {
          resultCommittedRef.current = true
          onGameComplete(result)
        }
      }
    }, 2000)
  }

  if (!gameStarted) {
    return (
      <div className="text-center max-w-2xl mx-auto">
        <div className="mb-8">
          <div className="text-8xl mb-4 animate-bounce">👋</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Copy My Moves</h2>
          <p className="text-lg text-gray-600 mb-6">I'll show you some fun moves and you copy them! Ready to play?</p>
        </div>

        <Button
          onClick={startGame}
          className="bg-gradient-to-r from-blue-400 to-purple-500 hover:from-blue-500 hover:to-purple-600 text-white px-8 py-4 rounded-full text-xl font-bold"
        >
          Let's Move! 👋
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

        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6 relative overflow-hidden">
          {/* Big side cartoons */}
          <div className="hidden md:block absolute left-2 bottom-2 text-7xl animate-[dance_1.3s_ease-in-out_infinite] select-none">🕺</div>
          <div className="hidden md:block absolute right-2 bottom-2 text-7xl animate-[dance2_1.3s_ease-in-out_infinite] select-none">💃</div>

          <div className="text-9xl mb-4 animate-pulse">{currentGesture.emoji}</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">{currentGesture.instruction}</h2>

          {countdown > 0 && <div className="text-4xl font-bold text-blue-600 animate-bounce">{countdown}</div>}

          {isDetecting && (
            <div className="text-xl font-semibold text-green-600 animate-pulse">
              I'm watching... Do the move now! 👀
            </div>
          )}

          {/* Debug info */}
          {isDetecting && debugInfoRef.current && (
            <div className="text-xs text-gray-500 mt-2 font-mono">
              Debug: {debugInfoRef.current}
            </div>
          )}

          {feedback && <p className="text-2xl font-bold text-green-600 animate-bounce mt-4">{feedback}</p>}
          <style jsx>{`
            @keyframes dance {
              0%, 100% { transform: translateY(0) rotate(-6deg) }
              50% { transform: translateY(-10px) rotate(6deg) }
            }
            @keyframes dance2 {
              0%, 100% { transform: translateY(0) rotate(6deg) }
              50% { transform: translateY(-10px) rotate(-6deg) }
            }
          `}</style>
        </div>
      </div>
    </div>
  )
}
