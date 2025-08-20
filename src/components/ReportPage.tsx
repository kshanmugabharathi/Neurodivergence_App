"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { SessionData } from "@/types"

interface ReportPageProps {
  sessionData: SessionData
  onRestart: () => void
}

export default function ReportPage({ sessionData, onRestart }: ReportPageProps) {
  const { user, games, overallScore, riskLevel, recommendations } = sessionData

  const getRiskColor = () => {
    switch (riskLevel) {
      case "Low":
        return "text-green-600 bg-green-100"
      case "Moderate":
        return "text-yellow-600 bg-yellow-100"
      case "High":
        return "text-red-600 bg-red-100"
      default:
        return "text-gray-600 bg-gray-100"
    }
  }

  const getRiskIcon = () => {
    switch (riskLevel) {
      case "Low":
        return "✅"
      case "Moderate":
        return "⚠️"
      case "High":
        return "🔴"
      default:
        return "❓"
    }
  }

  const downloadReport = () => {
    const reportData = {
      child: user.name,
      age: user.age,
      place: user.place,
      date: sessionData.timestamp.toLocaleDateString(),
      overallScore,
      riskLevel,
      gameResults: games.map((game) => ({
        game: game.gameType,
        score: Math.round(game.score),
        duration: Math.round(game.duration / 1000) + "s",
      })),
      recommendations,
    }

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `neuroscreening-${user.name}-${new Date().toISOString().split("T")[0]}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-3xl">
            📊
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Screening Report for {user.name}</h1>
          <p className="text-gray-600">
            Completed on {sessionData.timestamp.toLocaleDateString()}
            {user.place ? ` • ${user.place}` : ""}
          </p>
        </div>

        {/* Risk Level Card */}
        <Card className="mb-8 shadow-lg">
          <CardHeader className="text-center">
            <div className="text-6xl mb-4">{getRiskIcon()}</div>
            <CardTitle className="text-2xl">Overall Assessment</CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <div className={`inline-block px-6 py-3 rounded-full font-bold text-xl ${getRiskColor()}`}>
              {riskLevel} Risk Level
            </div>
            <p className="text-lg text-gray-600 mt-4">Score: {overallScore}/10</p>
          </CardContent>
        </Card>

        {/* Game Results */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">Game Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              {games.map((game, index) => (
                <div key={index} className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold capitalize">{game.gameType} Game</h3>
                    <span className="text-2xl">
                      {game.gameType === "color" && "🎨"}
                      {game.gameType === "gesture" && "👋"}
                      {game.gameType === "spinning" && "🌀"}
                      {game.gameType === "attention" && "⭐"}
                    </span>
                  </div>
                  <div className="text-lg font-bold text-blue-600">{Math.round(game.score)}%</div>
                  <div className="text-sm text-gray-600">Duration: {Math.round(game.duration / 1000)}s</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Recommendations */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">Recommendations</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-blue-50 p-4 rounded-lg mb-4">
              <p className="text-sm text-blue-800 font-semibold">
                ⚠️ Important: This is a preliminary screening tool, not a diagnostic assessment. Please consult with a
                qualified healthcare professional for accurate diagnosis.
              </p>
            </div>
            <ul className="space-y-3">
              {recommendations.map((rec, index) => (
                <li key={index} className="flex items-start">
                  <span className="text-green-500 mr-2 mt-1">•</span>
                  <span className="text-gray-700">{rec}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button onClick={downloadReport} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3">
            Download Report 📄
          </Button>
          <Button onClick={onRestart} className="bg-green-600 hover:bg-green-700 text-white px-6 py-3">
            New Session 🔄
          </Button>
        </div>
      </div>
    </div>
  )
}
