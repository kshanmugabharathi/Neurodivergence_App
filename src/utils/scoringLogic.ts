import type { GameResult, BehaviorMetrics } from "@/types"

export function calculateOverallScore(gameResults: GameResult[], behaviorMetrics: BehaviorMetrics): number {
  // 🎯 SCORING LOGIC EXPLANATION:
  // - LOWER scores = LOWER risk (typical development)
  // - HIGHER scores = HIGHER risk (potential neurodivergence indicators)

  let riskScore = 0

  // 1. GAME PERFORMANCE ANALYSIS (0-3 points)
  // Poor game performance can indicate attention/processing difficulties
  const gameAverage = gameResults.reduce((sum, game) => sum + game.score / 100, 0) / gameResults.length

  if (gameAverage < 0.4)
    riskScore += 3 // Very poor performance
  else if (gameAverage < 0.6)
    riskScore += 2 // Below average performance
  else if (gameAverage < 0.8) riskScore += 1 // Slightly below average
  // Good performance (0.8+) adds 0 points

  // 2. EYE CONTACT ANALYSIS (0-3 points)
  // Reduced eye contact is a common neurodivergence indicator
  const avgEyeContact =
    behaviorMetrics.eyeContact.length > 0
      ? behaviorMetrics.eyeContact.reduce((a, b) => a + b, 0) / behaviorMetrics.eyeContact.length
      : 0.5

  if (avgEyeContact < 0.3)
    riskScore += 3 // Very limited eye contact
  else if (avgEyeContact < 0.5)
    riskScore += 2 // Limited eye contact
  else if (avgEyeContact < 0.7) riskScore += 1 // Somewhat limited eye contact
  // Good eye contact (0.7+) adds 0 points

  // 3. EMOTIONAL EXPRESSION VARIETY (0-2 points)
  // Limited emotional range can indicate neurodivergence
  const emotionVariety = new Set(behaviorMetrics.emotions).size

  if (emotionVariety <= 1)
    riskScore += 2 // Very limited emotional range
  else if (emotionVariety <= 2) riskScore += 1 // Limited emotional range
  // Good emotional variety (3+) adds 0 points

  // 4. GESTURE/MOVEMENT PATTERNS (0-2 points)
  // Repetitive or limited gestures can indicate neurodivergence
  const gestureVariety = new Set(behaviorMetrics.gestures).size
  const stillGestures = behaviorMetrics.gestures.filter((g) => g === "still").length
  const stillRatio = behaviorMetrics.gestures.length > 0 ? stillGestures / behaviorMetrics.gestures.length : 0

  if (stillRatio > 0.8 || gestureVariety <= 1)
    riskScore += 2 // Very limited movement
  else if (stillRatio > 0.6 || gestureVariety <= 2) riskScore += 1 // Somewhat limited movement
  // Good movement variety adds 0 points

  return Math.min(10, riskScore)
}

export function generateRecommendations(
  overallScore: number,
  gameResults: GameResult[],
  behaviorMetrics: BehaviorMetrics,
): string[] {
  const recommendations: string[] = []

  // Add scoring explanation first
  recommendations.push(`📊 Risk Assessment Score: ${overallScore}/10`)

  if (overallScore <= 3) {
    recommendations.push("✅ LOW RISK: Typical developmental patterns observed")
    recommendations.push("🎉 Your child shows good engagement and social interaction skills")
    recommendations.push("📚 Continue regular developmental activities and play")
    recommendations.push("👨‍⚕️ Maintain routine pediatric check-ups")
  } else if (overallScore <= 6) {
    recommendations.push("⚠️ MODERATE RISK: Some areas may benefit from attention")
    recommendations.push("👀 Consider monitoring development more closely")
    recommendations.push("🎮 Engage in activities that support areas of concern")
    recommendations.push("👨‍⚕️ Discuss observations with your pediatrician")
    recommendations.push("📅 Consider follow-up screening in 6 months")
  } else {
    recommendations.push("🔴 HIGHER RISK: Multiple indicators suggest further evaluation needed")
    recommendations.push("🏥 Strongly consider consultation with a pediatric developmental specialist")
    recommendations.push("🎯 Early intervention services may be beneficial")
    recommendations.push("👥 Connect with local autism support groups and resources")
    recommendations.push("📋 Consider comprehensive developmental assessment")
  }

  // Specific behavioral recommendations
  const avgEyeContact =
    behaviorMetrics.eyeContact.length > 0
      ? behaviorMetrics.eyeContact.reduce((a, b) => a + b, 0) / behaviorMetrics.eyeContact.length
      : 0.5

  if (avgEyeContact < 0.5) {
    recommendations.push("👁️ FOCUS AREA: Practice eye contact through fun face-to-face games")
  }

  const emotionVariety = new Set(behaviorMetrics.emotions).size
  if (emotionVariety <= 2) {
    recommendations.push("😊 FOCUS AREA: Encourage emotional expression through storytelling and play")
  }

  const gestureVariety = new Set(behaviorMetrics.gestures).size
  if (gestureVariety <= 2) {
    recommendations.push("🤲 FOCUS AREA: Practice different movements through action songs and games")
  }

  // Game-specific recommendations
  gameResults.forEach((game) => {
    if (game.score < 60) {
      switch (game.gameType) {
        case "color":
          recommendations.push("🌈 PRACTICE: Color recognition activities with everyday objects")
          break
        case "gesture":
          recommendations.push("🤸‍♀️ PRACTICE: Imitation games like 'Simon Says' and mirror play")
          break
        case "spinning":
          recommendations.push("⏰ PRACTICE: Timing activities and cause-and-effect games")
          break
        case "attention":
          recommendations.push("🔍 PRACTICE: Focus-building activities like puzzles and matching games")
          break
      }
    }
  })

  recommendations.push("")
  recommendations.push("⚠️ IMPORTANT DISCLAIMER:")
  recommendations.push("• This is a screening tool, NOT a medical diagnosis")
  recommendations.push("• Results should be discussed with healthcare professionals")
  recommendations.push("• Many factors can influence screening results")
  recommendations.push("• Professional evaluation is needed for accurate assessment")

  return recommendations
}
