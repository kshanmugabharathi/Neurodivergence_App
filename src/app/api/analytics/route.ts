import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Session from '@/models/Session'
import User from '@/models/User'

export async function GET(request: NextRequest) {
  try {
    await dbConnect()
    
    const { searchParams } = new URL(request.url)
    const place = searchParams.get('place')
    const timeRange = searchParams.get('timeRange') || '30' // days

    // Calculate date range
    const endDate = new Date()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - parseInt(timeRange))

    let query: any = {
      createdAt: {
        $gte: startDate,
        $lte: endDate
      }
    }

    if (place) {
      query['user.place'] = new RegExp(place, 'i')
    }

    // Get basic statistics
    const totalSessions = await Session.countDocuments(query)
    const totalUsers = await User.countDocuments({
      createdAt: { $gte: startDate, $lte: endDate },
      ...(place && { place: new RegExp(place, 'i') })
    })

    // Get risk level distribution
    const riskLevelStats = await Session.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$riskLevel',
          count: { $sum: 1 },
          avgScore: { $avg: '$overallScore' }
        }
      }
    ])

    // Get average scores by game
    const gameStats = await Session.aggregate([
      { $match: query },
      { $unwind: '$games' },
      {
        $group: {
          _id: '$games.gameId',
          gameName: { $first: '$games.gameName' },
          avgScore: { $avg: '$games.score' },
          totalAttempts: { $sum: '$games.attempts' },
          totalTime: { $sum: '$games.timeSpent' },
          count: { $sum: 1 }
        }
      }
    ])

    // Get place-wise statistics
    const placeStats = await Session.aggregate([
      { $match: query },
      {
        $group: {
          _id: '$user.place',
          sessions: { $sum: 1 },
          avgScore: { $avg: '$overallScore' },
          users: { $addToSet: '$user.name' }
        }
      },
      {
        $project: {
          place: '$_id',
          sessions: 1,
          avgScore: 1,
          uniqueUsers: { $size: '$users' }
        }
      },
      { $sort: { sessions: -1 } },
      { $limit: 10 }
    ])

    // Get age group statistics
    const ageStats = await Session.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            $switch: {
              branches: [
                { case: { $lt: ['$user.age', 6] }, then: '3-5 years' },
                { case: { $lt: ['$user.age', 9] }, then: '6-8 years' },
                { case: { $lt: ['$user.age', 12] }, then: '9-11 years' },
                { case: { $lt: ['$user.age', 15] }, then: '12-14 years' }
              ],
              default: '15+ years'
            }
          },
          count: { $sum: 1 },
          avgScore: { $avg: '$overallScore' }
        }
      }
    ])

    // Get recent trends (last 7 days)
    const trendQuery = {
      createdAt: {
        $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        $lte: new Date()
      }
    }
    if (place) trendQuery['user.place'] = new RegExp(place, 'i')

    const dailyTrends = await Session.aggregate([
      { $match: trendQuery },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          sessions: { $sum: 1 },
          avgScore: { $avg: '$overallScore' }
        }
      },
      { $sort: { _id: 1 } }
    ])

    return NextResponse.json({
      summary: {
        totalSessions,
        totalUsers,
        timeRange: `${timeRange} days`,
        place: place || 'All places'
      },
      riskLevelDistribution: riskLevelStats,
      gamePerformance: gameStats,
      placeStatistics: placeStats,
      ageGroupStatistics: ageStats,
      dailyTrends,
      generatedAt: new Date().toISOString()
    })

  } catch (error) {
    console.error('Analytics error:', error)
    return NextResponse.json(
      { error: 'Failed to generate analytics' },
      { status: 500 }
    )
  }
}
