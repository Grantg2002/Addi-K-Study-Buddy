export interface MailProvider {
  sendEmail(to: string, subject: string, html: string, text?: string): Promise<void>
  sendWeeklyDigest(to: string, data: any): Promise<void>
}

class ResendMailProvider implements MailProvider {
  private apiKey: string
  private fromEmail: string

  constructor(apiKey: string, fromEmail: string) {
    this.apiKey = apiKey
    this.fromEmail = fromEmail
  }

  async sendEmail(to: string, subject: string, html: string, text?: string): Promise<void> {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          from: this.fromEmail,
          to: [to],
          subject,
          html,
          text: text || html.replace(/<[^>]*>/g, '') // Strip HTML tags for text version
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(`Resend API error: ${error.message}`)
      }

      const result = await response.json()
      console.log('Email sent successfully:', result.id)
    } catch (error) {
      console.error('Resend email error:', error)
      throw new Error('Failed to send email')
    }
  }

  async sendWeeklyDigest(to: string, data: any): Promise<void> {
    const { weekOf, targets, recentSessions, confusionPairs, upcomingDue } = data

    const subject = `📚 Weekly Study Digest - Week of ${new Date(weekOf).toLocaleDateString()}`
    
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Weekly Study Digest</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 30px; }
          .section { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
          .metric { display: inline-block; background: white; padding: 15px; border-radius: 6px; margin: 5px; text-align: center; min-width: 100px; }
          .metric-value { font-size: 24px; font-weight: bold; color: #667eea; }
          .metric-label { font-size: 12px; color: #666; text-transform: uppercase; }
          .confusion-item { background: #fff3cd; border-left: 4px solid #ffc107; padding: 10px; margin: 5px 0; }
          .session-item { background: #d1ecf1; border-left: 4px solid #17a2b8; padding: 10px; margin: 5px 0; }
          .footer { text-align: center; color: #666; font-size: 12px; margin-top: 30px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📚 Weekly Study Digest</h1>
          <p>Week of ${new Date(weekOf).toLocaleDateString()}</p>
        </div>

        <div class="section">
          <h2>🎯 This Week's Targets</h2>
          <div class="metric">
            <div class="metric-value">${targets.dailyNew}</div>
            <div class="metric-label">New Cards/Day</div>
          </div>
          <div class="metric">
            <div class="metric-value">${targets.dailyReview}</div>
            <div class="metric-label">Review Cards/Day</div>
          </div>
          <div class="metric">
            <div class="metric-value">${targets.totalDue}</div>
            <div class="metric-label">Total Due</div>
          </div>
          <div class="metric">
            <div class="metric-value">${targets.focusSubject}</div>
            <div class="metric-label">Focus Subject</div>
          </div>
        </div>

        ${recentSessions.length > 0 ? `
        <div class="section">
          <h2>📊 Recent Study Sessions</h2>
          ${recentSessions.slice(0, 5).map(session => `
            <div class="session-item">
              <strong>${session.type}</strong> - ${session.date}<br>
              ${session.cardsStudied} cards studied, ${session.accuracy}% accuracy
            </div>
          `).join('')}
        </div>
        ` : ''}

        ${confusionPairs.length > 0 ? `
        <div class="section">
          <h2>⚠️ Areas to Focus On</h2>
          <p>These topics have caused confusion and need extra attention:</p>
          ${confusionPairs.slice(0, 3).map(pair => `
            <div class="confusion-item">
              <strong>${pair.subject}</strong><br>
              ${pair.count} confusions detected
            </div>
          `).join('')}
        </div>
        ` : ''}

        ${upcomingDue.length > 0 ? `
        <div class="section">
          <h2>📅 Upcoming Reviews</h2>
          <p>You have ${upcomingDue.length} cards due for review this week. Keep up the great work!</p>
        </div>
        ` : ''}

        <div class="footer">
          <p>Keep studying smart! 🧠</p>
          <p>This digest is generated automatically by your Study Assistant.</p>
        </div>
      </body>
      </html>
    `

    const text = `
Weekly Study Digest - Week of ${new Date(weekOf).toLocaleDateString()}

This Week's Targets:
- New Cards/Day: ${targets.dailyNew}
- Review Cards/Day: ${targets.dailyReview}
- Total Due: ${targets.totalDue}
- Focus Subject: ${targets.focusSubject}

${recentSessions.length > 0 ? `
Recent Study Sessions:
${recentSessions.slice(0, 5).map(session => 
  `- ${session.type} (${session.date}): ${session.cardsStudied} cards, ${session.accuracy}% accuracy`
).join('\n')}
` : ''}

${confusionPairs.length > 0 ? `
Areas to Focus On:
${confusionPairs.slice(0, 3).map(pair => 
  `- ${pair.subject}: ${pair.count} confusions detected`
).join('\n')}
` : ''}

Keep studying smart! 🧠
    `.trim()

    await this.sendEmail(to, subject, html, text)
  }
}

// Singleton instance
let mailProvider: MailProvider | null = null

export function getMailProvider(): MailProvider {
  if (!mailProvider) {
    const apiKey = process.env.RESEND_API_KEY
    const fromEmail = process.env.EMAIL_FROM || 'noreply@studybuddy.com'
    
    if (!apiKey) {
      throw new Error('RESEND_API_KEY is required for email functionality')
    }
    
    mailProvider = new ResendMailProvider(apiKey, fromEmail)
  }
  
  return mailProvider
}

// Convenience functions
export async function sendEmail(to: string, subject: string, html: string, text?: string): Promise<void> {
  const provider = getMailProvider()
  return provider.sendEmail(to, subject, html, text)
}

export async function sendWeeklyDigest(to: string, data: any): Promise<void> {
  const provider = getMailProvider()
  return provider.sendWeeklyDigest(to, data)
}

// Email templates
export const EMAIL_TEMPLATES = {
  WELCOME: (name: string) => ({
    subject: 'Welcome to your Study Assistant! 🎓',
    html: `
      <h1>Welcome, ${name}!</h1>
      <p>Your AI-powered study assistant is ready to help you ace your classes.</p>
      <p>Get started by uploading your study materials and creating your first study session.</p>
    `
  }),

  STUDY_REMINDER: (dueCount: number) => ({
    subject: `📚 ${dueCount} cards due for review`,
    html: `
      <h2>Study Reminder</h2>
      <p>You have <strong>${dueCount}</strong> cards due for review.</p>
      <p>Keep your streak alive with a quick study session!</p>
    `
  }),

  STREAK_ACHIEVEMENT: (streak: number) => ({
    subject: `🔥 ${streak} day study streak!`,
    html: `
      <h2>Amazing streak!</h2>
      <p>You've studied for <strong>${streak} days</strong> in a row!</p>
      <p>Consistency is key to learning success. Keep it up!</p>
    `
  })
}
