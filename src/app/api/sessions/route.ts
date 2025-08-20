import { NextRequest, NextResponse } from 'next/server'
import dbConnect from '@/lib/mongodb'
import Session from '@/models/Session'
import User from '@/models/User'

export async function POST(request: NextRequest) {
  try {
    await dbConnect()
    
    const body = await request.json()
    const { 
      user, 
      games, 
      behaviorMetrics, 
      overallScore, 
      riskLevel, 
      recommendations,
      sessionDuration,
      deviceInfo,
      mediaPipeStats
    } = body

    // Validate required fields
    if (!user || !games || !overallScore || !riskLevel) {
      return NextResponse.json(
        { error: 'User, games, overallScore, and riskLevel are required' },
        { status: 400 }
      )
    }

    // Find or create user
    let dbUser = await User.findOne({ 
      name: user.name, 
      place: user.place, 
      age: user.age 
    })

    if (!dbUser) {
      dbUser = new User({
        name: user.name,
        age: user.age,
        place: user.place
      })
      await dbUser.save()
    }

    // Create session
    const session = new Session({
      userId: dbUser._id,
      user: {
        name: user.name,
        age: user.age,
        place: user.place
      },
      games: games.map((game: any) => ({
        gameId: game.gameId,
        gameName: game.gameName,
        score: game.score,
        timeSpent: game.timeSpent || 0,
        attempts: game.attempts || 0,
        completed: game.completed !== false,
        details: game.details || {}
      })),
      behaviorMetrics: {
        eyeContact: behaviorMetrics?.eyeContact || [],
        emotions: behaviorMetrics?.emotions || [],
        gestures: behaviorMetrics?.gestures || [],
        attentionSpan: behaviorMetrics?.attentionSpan || []
      },
      overallScore,
      riskLevel,
      recommendations: recommendations || [],
      sessionDuration: sessionDuration || 0,
      deviceInfo: deviceInfo || {},
      mediaPipeStats: mediaPipeStats || {}
    })

    await session.save()

    // Update user statistics
    const userSessions = await Session.find({ userId: dbUser._id })
    dbUser.totalSessions = userSessions.length
    dbUser.averageScore = userSessions.reduce((sum, sess) => sum + sess.overallScore, 0) / userSessions.length
    await dbUser.save()

    return NextResponse.json({
      message: 'Session saved successfully',
      session: session,
      userStats: {
        totalSessions: dbUser.totalSessions,
        averageScore: dbUser.averageScore
      }
    }, { status: 201 })

  } catch (error) {
    console.error('Session creation error:', error)
    return NextResponse.json(
      { error: 'Failed to save session' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    await dbConnect()
    
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const place = searchParams.get('place')
    const riskLevel = searchParams.get('riskLevel')
    const limit = parseInt(searchParams.get('limit') || '50')
    const page = parseInt(searchParams.get('page') || '1')

    let query: any = {}

    if (userId) query.userId = userId
    if (place) query['user.place'] = new RegExp(place, 'i')
    if (riskLevel) query.riskLevel = riskLevel

    const skip = (page - 1) * limit

    const sessions = await Session.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('userId', 'name age place')

    const total = await Session.countDocuments(query)

    return NextResponse.json({
      sessions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('Session fetch error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch sessions' },
      { status: 500 }
    )
  }
}
