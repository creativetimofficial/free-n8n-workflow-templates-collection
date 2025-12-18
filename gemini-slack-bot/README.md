# Gemini Slack Bot

A standalone Slack bot powered by Google Gemini AI. Get all Gemini AI features directly in your Slack workspace.

## Features

- **Natural Conversations** - Chat with Gemini AI via @mentions or DMs
- **Code Generation** - Write code in any programming language
- **Code Review** - Analyze and improve code snippets
- **Text Summarization** - Summarize long texts or documents
- **Translation** - Translate between any languages
- **Creative Writing** - Generate stories, marketing copy, etc.
- **Data Analysis** - Help analyze and interpret data
- **Research** - Detailed explanations on any topic
- **Conversation Memory** - Maintains context within threads
- **Slash Command** - Quick access via `/gemini` command

---

## Step-by-Step Setup Guide

### Prerequisites

- Node.js 18 or higher installed
- A Slack workspace where you have admin permissions
- A Google account for Gemini API access

---

## Part 1: Create a Slack App

### Step 1.1: Create New Slack App

1. Go to **https://api.slack.com/apps**
2. Click **"Create New App"**
3. Select **"From scratch"**
4. Enter App Name: `Gemini AI Assistant`
5. Select your Slack workspace
6. Click **"Create App"**

### Step 1.2: Enable Socket Mode

1. In the left sidebar, click **"Socket Mode"**
2. Toggle **"Enable Socket Mode"** to **ON**
3. When prompted, give the token a name: `gemini-socket-token`
4. Click **"Generate"**
5. **Copy the App-Level Token** (starts with `xapp-`) - save this as `SLACK_APP_TOKEN`

### Step 1.3: Configure OAuth & Permissions

1. In the left sidebar, click **"OAuth & Permissions"**
2. Scroll to **"Scopes"** section
3. Under **"Bot Token Scopes"**, click **"Add an OAuth Scope"** and add:

| Scope | Purpose |
|-------|---------|
| `app_mentions:read` | Read messages that mention the bot |
| `chat:write` | Send messages |
| `reactions:read` | View emoji reactions |
| `reactions:write` | Add/remove emoji reactions |
| `channels:history` | View messages in public channels |
| `groups:history` | View messages in private channels |
| `im:history` | View direct messages |
| `im:read` | View basic DM info |
| `im:write` | Start direct messages |
| `mpim:history` | View group direct messages |
| `commands` | Add slash commands |

### Step 1.4: Install App to Workspace

1. Scroll up to **"OAuth Tokens for Your Workspace"**
2. Click **"Install to Workspace"**
3. Review permissions and click **"Allow"**
4. **Copy the "Bot User OAuth Token"** (starts with `xoxb-`) - save this as `SLACK_BOT_TOKEN`

### Step 1.5: Get Signing Secret

1. In the left sidebar, click **"Basic Information"**
2. Scroll to **"App Credentials"**
3. **Copy the "Signing Secret"** - save this as `SLACK_SIGNING_SECRET`

### Step 1.6: Enable Event Subscriptions

1. In the left sidebar, click **"Event Subscriptions"**
2. Toggle **"Enable Events"** to **ON**
3. Expand **"Subscribe to bot events"**
4. Click **"Add Bot User Event"** and add:
   - `app_mention`
   - `message.im`
5. Click **"Save Changes"**

### Step 1.7: Create Slash Command (Optional)

1. In the left sidebar, click **"Slash Commands"**
2. Click **"Create New Command"**
3. Fill in:
   - Command: `/gemini`
   - Short Description: `Ask Gemini AI a question`
   - Usage Hint: `[your question]`
4. Click **"Save"**

---

## Part 2: Get Google Gemini API Key

### Step 2.1: Access Google AI Studio

1. Go to **https://aistudio.google.com/apikey**
2. Sign in with your Google account

### Step 2.2: Create API Key

1. Click **"Create API Key"**
2. Select an existing Google Cloud project or create a new one
3. **Copy the API key** - save this as `GEMINI_API_KEY`

---

## Part 3: Configure and Run the Bot

### Step 3.1: Clone and Install

```bash
# Navigate to the bot directory
cd gemini-slack-bot

# Install dependencies
npm install
```

### Step 3.2: Configure Environment Variables

```bash
# Copy the example environment file
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Slack Configuration
SLACK_BOT_TOKEN=xoxb-your-bot-token-here
SLACK_SIGNING_SECRET=your-signing-secret-here
SLACK_APP_TOKEN=xapp-your-app-token-here

# Google Gemini Configuration
GEMINI_API_KEY=your-gemini-api-key-here

# Server Port (optional)
PORT=3000
```

### Step 3.3: Start the Bot

```bash
# For development (auto-restart on changes)
npm run dev

# For production
npm start
```

You should see:
```
⚡️ Gemini Slack Bot is running on port 3000!
Bot is ready to receive messages.
```

---

## Part 4: Test the Bot

### Step 4.1: Invite Bot to a Channel

1. Open Slack
2. Go to any channel
3. Type: `/invite @Gemini AI Assistant`
4. Or: Click channel name → "Integrations" → "Add apps"

### Step 4.2: Test Messages

**Basic Conversation:**
```
@Gemini AI Assistant Hello! Can you introduce yourself?
```

**Code Generation:**
```
@Gemini AI Assistant Write a Python function to find the factorial of a number
```

**Summarization:**
```
@Gemini AI Assistant Summarize the benefits of microservices architecture
```

**Translation:**
```
@Gemini AI Assistant Translate "Good morning, how are you?" to French, Spanish, and Japanese
```

**Code Review:**
```
@Gemini AI Assistant Review this code:
function add(a,b){return a+b}
```

### Step 4.3: Test Direct Messages

1. Click on the bot in your Slack sidebar
2. Send a direct message - no @mention needed!

### Step 4.4: Test Slash Command

```
/gemini What is machine learning?
```

### Step 4.5: Test Conversation Memory

1. Ask a question in a channel
2. Reply in the same thread with a follow-up
3. The bot remembers the conversation context!

---

## Deployment Options

### Option 1: Run on a Server (VPS/Cloud)

```bash
# Using PM2 for process management
npm install -g pm2
pm2 start index.js --name gemini-slack-bot
pm2 save
pm2 startup
```

### Option 2: Deploy to Railway

1. Push code to GitHub
2. Go to [railway.app](https://railway.app)
3. Create new project from GitHub repo
4. Add environment variables in Railway dashboard
5. Deploy!

### Option 3: Deploy to Render

1. Push code to GitHub
2. Go to [render.com](https://render.com)
3. Create new "Web Service"
4. Connect GitHub repo
5. Add environment variables
6. Deploy!

### Option 4: Deploy to Heroku

```bash
# Install Heroku CLI, then:
heroku create gemini-slack-bot
heroku config:set SLACK_BOT_TOKEN=xoxb-...
heroku config:set SLACK_SIGNING_SECRET=...
heroku config:set SLACK_APP_TOKEN=xapp-...
heroku config:set GEMINI_API_KEY=...
git push heroku main
```

---

## Troubleshooting

| Issue | Solution |
|-------|----------|
| Bot doesn't respond | Check if the bot is running and Socket Mode is enabled |
| "not_authed" error | Verify `SLACK_BOT_TOKEN` is correct |
| "invalid_auth" error | Check all Slack tokens are from the same app |
| Gemini API error | Verify API key is valid and has quota |
| No reactions appear | Ensure `reactions:write` scope is added |
| Can't DM the bot | Add `im:write` and `im:read` scopes |

### Check Logs

The bot logs errors to the console. Look for:
- `Gemini API Error:` - Issues with Google API
- `Error processing message:` - General processing errors

### Common Fixes

1. **Reinstall the Slack App**: After adding new scopes, reinstall the app to your workspace
2. **Regenerate Tokens**: If tokens seem invalid, regenerate them in the Slack App settings
3. **Check API Quota**: Gemini API has rate limits - check your usage at Google AI Studio

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `SLACK_BOT_TOKEN` | Yes | Bot User OAuth Token (xoxb-...) |
| `SLACK_SIGNING_SECRET` | Yes | App Signing Secret |
| `SLACK_APP_TOKEN` | Yes | App-Level Token for Socket Mode (xapp-...) |
| `GEMINI_API_KEY` | Yes | Google Gemini API Key |
| `PORT` | No | Server port (default: 3000) |

---

## Features in Detail

### Conversation Memory
- Each thread maintains its own conversation history
- Context is preserved for follow-up questions
- History is automatically cleaned up after 1 hour of inactivity

### Visual Feedback
- 👀 emoji appears while processing
- ✅ emoji appears when complete
- ❌ emoji appears on errors

### Long Message Handling
- Responses over 3900 characters are automatically split
- Splits occur at natural break points (paragraphs, sentences)

---

## License

MIT License - feel free to use and modify!
