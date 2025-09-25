# 🎓 Addi's Study Assistant

An AI-powered study platform built with evidence-based learning science principles. Features spaced repetition, interleaving, semantic search, and automated content generation from uploaded materials.

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- PostgreSQL database
- API keys for external services (see Environment Variables)

### Installation

1. **Clone and install dependencies:**
```bash
git clone <repository-url>
cd addis-study-assistant
npm install
```

2. **Set up environment variables:**
```bash
cp env.example .env
# Edit .env with your API keys and database URL
```

3. **Set up the database:**
```bash
# Generate Prisma client
npm run prisma:generate

# Run database migrations
npm run prisma:migrate

# (Optional) Seed with sample data
npm run db:seed
```

4. **Start the development server:**
```bash
npm run dev
```

Visit `http://localhost:3000` to see the application.

## 🔧 Environment Variables

### Required (Core Functionality)
```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/study_assistant"

# Authentication
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"

# OpenAI (Required for core features)
OPENAI_API_KEY="sk-your-openai-api-key"
OPENAI_MODEL="gpt-4-turbo-preview"
```

### Optional (Enhanced Features)
```env
# Email Service
EMAIL_SERVER_HOST="smtp.gmail.com"
EMAIL_SERVER_PORT=587
EMAIL_SERVER_USER="your-email@gmail.com"
EMAIL_SERVER_PASSWORD="your-app-password"
EMAIL_FROM="noreply@studybuddy.com"

# Text-to-Speech
TTS_PROVIDER="elevenlabs" # or "playht"
ELEVENLABS_API_KEY="your-elevenlabs-api-key"
PLAYHT_API_KEY="your-playht-api-key"
PLAYHT_USER_ID="your-playht-user-id"

# Speech-to-Text
STT_PROVIDER="openai" # or "deepgram"
DEEPGRAM_API_KEY="your-deepgram-api-key"

# Email Delivery
RESEND_API_KEY="re_your-resend-api-key"

# File Storage (Production)
S3_BUCKET_NAME="your-s3-bucket"
S3_REGION="us-east-1"
AWS_ACCESS_KEY_ID="your-aws-access-key"
AWS_SECRET_ACCESS_KEY="your-aws-secret-key"

# Feature Toggles
ENABLE_CRON=true
ENABLE_WEEKLY_EMAIL=true
ENABLE_AUDIO_PROCESSING=true
ENABLE_SEMANTIC_SEARCH=false
ENABLE_TELEMETRY=true
```

## 📚 Features

### Core Learning Features
- **Spaced Repetition System (SRS)**: SM-2-like algorithm with successive relearning
- **Interleaving**: Mixed topic sessions to improve discrimination
- **Quick Recall**: 60-180 second micro-study sessions
- **Targeted Sessions**: Focused practice with specific topics
- **Exam Mode**: Cumulative mixed practice with error analysis

### Content Processing
- **Multi-format Upload**: PDF, images, DOCX, TXT, Excel, CSV
- **OCR Processing**: Extract text from images and scanned documents
- **AI Card Generation**: Automatically create flashcards from uploaded content
- **Audio Processing**: Transcribe voice notes and generate TTS summaries

### Advanced Features
- **Semantic Search**: Vector-based content search with embeddings
- **Physics Sequences**: Worked → Faded → Independent problem progression
- **Weekly Digests**: Automated email summaries of study progress
- **Learning Analytics**: Performance tracking and concept analysis
- **Telemetry**: Continual model improvement based on user performance

### Accessibility
- **WCAG 2.1 AA Compliant**: Full keyboard navigation and screen reader support
- **Reduced Motion**: Respects user preferences
- **Text-to-Speech**: Style-inspired voice options (no celebrity names)
- **High Contrast**: Enhanced visibility options

## 🏗️ Architecture

### Tech Stack
- **Framework**: Next.js 14 (App Router)
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: NextAuth.js (Magic Link)
- **Styling**: Tailwind CSS + shadcn/ui
- **AI**: OpenAI (GPT-4, Vision, Embeddings)
- **Audio**: ElevenLabs/PlayHT (TTS), Whisper/Deepgram (STT)

### Database Schema
- **User Management**: Users, Sessions, Accounts
- **Content**: Subjects, Topics, Cards, SRS tracking
- **Analytics**: Learning Events, Concept Stats, Model Snapshots
- **Processing**: Content Sources, Document Chunks, Processing Jobs

### API Routes
```
/api/study/queue          # Get study queue with interleaving
/api/study/grade          # Submit card responses with telemetry
/api/ingest/process       # Process uploaded files → cards
/api/ingest/excel         # Process Excel/CSV files
/api/audio/process        # Audio transcription + TTS
/api/embed/chunk          # Generate embeddings for content
/api/search/semantic      # Vector-based content search
/api/cron/weekly-email    # Automated weekly digests
/api/cron/retrain         # Model retraining from telemetry
```

## 🧪 Testing

### Manual Testing Checklist

1. **Quick Recall Flow**
   - [ ] Navigate to `/quick/physiology`
   - [ ] Verify 5 cards load with interleaving
   - [ ] Test free recall → answer reveal → grading
   - [ ] Check successive relearning hints

2. **Upload → OCR → Cards**
   - [ ] Upload PDF/image file
   - [ ] Verify processing status updates
   - [ ] Check 20-40 cards generated with source attribution

3. **Audio Processing**
   - [ ] Upload audio file
   - [ ] Verify transcription + card generation
   - [ ] Check TTS summary audio response

4. **Admin Features**
   - [ ] Visit `/admin/toggles` - verify provider status
   - [ ] Visit `/admin/sources` - check content processing
   - [ ] Visit `/admin/concepts` - view learning analytics

### API Testing
```bash
# Test study queue
curl -X GET "http://localhost:3000/api/study/queue?subject=physiology&count=5"

# Test file processing
curl -X POST "http://localhost:3000/api/ingest/process" \
  -H "Content-Type: application/json" \
  -d '{"subjectId": "subject_id", "fileUrl": "file_url", "fileType": "pdf"}'

# Test semantic search
curl -X POST "http://localhost:3000/api/search/semantic" \
  -H "Content-Type: application/json" \
  -d '{"query": "cardiovascular system", "topK": 5}'
```

## 🚀 Deployment

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Environment Variables for Production
Set these in your Vercel project settings:
- All required environment variables from `.env.example`
- `NEXTAUTH_URL` should be your production domain
- `DATABASE_URL` should point to your production PostgreSQL instance

### CRON Jobs (Optional)
Add these to Vercel for automated tasks:
- Weekly plan: `/api/cron/weekly` (Sundays at 7pm ET)
- Weekly email: `/api/cron/weekly-email` (Sundays at 8pm ET)  
- Model retrain: `/api/cron/retrain` (Daily at 2am ET)

## 📖 Learning Science Implementation

### Evidence-Based Features
- **Retrieval Practice**: Free recall before answer reveal
- **Spaced Repetition**: SM-2-like algorithm with ease factors
- **Interleaving**: Mixed topic sessions every 3-4 items
- **Dual Coding**: Text + visual + audio combinations
- **Cognitive Load Management**: Progressive disclosure and chunking

### Subject-Specific Optimizations
- **Physiology**: Mechanism → Outcome cards, interactive diagrams
- **Anatomy**: Image labeling, spatial relationships, clinical correlations
- **Physics**: Formula derivation, worked examples, dimensional analysis

### Avoiding Ineffective Methods
- No "learning styles" targeting
- No emphasis on highlighting/rereading
- No celebrity voice claims (style-inspired only)

## 🔒 Security & Privacy

- **Authentication**: Magic link only (no passwords)
- **Data Privacy**: All user content private by default
- **API Security**: Server-side only provider calls
- **No Secrets in Client**: All API keys server-side only

## 📊 Monitoring & Analytics

### Built-in Analytics
- Study streak tracking
- Retention rate calculations
- Confusion pair detection
- Concept performance analysis

### Admin Dashboard
- Provider status monitoring
- Content source processing
- Learning analytics by concept
- Feature toggle management

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -m 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Support

For issues and questions:
1. Check the admin toggle page (`/admin/toggles`) for configuration issues
2. Review the test plan in `docs/TESTPLAN.md`
3. Check environment variables match `env.example`
4. Ensure all required providers are configured

---

Built with ❤️ for evidence-based learning and academic success.