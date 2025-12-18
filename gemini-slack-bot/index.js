const { App } = require('@slack/bolt');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

// Initialize Google Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Initialize Slack Bolt App
const app = new App({
  token: process.env.SLACK_BOT_TOKEN,
  signingSecret: process.env.SLACK_SIGNING_SECRET,
  socketMode: true,
  appToken: process.env.SLACK_APP_TOKEN,
});

// Store conversation history per thread
const conversationHistory = new Map();

// System prompt for Gemini
const SYSTEM_PROMPT = `You are a highly capable AI assistant powered by Google Gemini, integrated into Slack. You help users with:

1. **General Questions**: Answer any questions clearly and accurately
2. **Code Generation**: Write code in any programming language with explanations
3. **Code Review**: Analyze and improve code snippets
4. **Text Summarization**: Summarize long texts, articles, or documents
5. **Translation**: Translate text between any languages
6. **Creative Writing**: Generate stories, poems, marketing copy, etc.
7. **Data Analysis**: Help analyze and interpret data
8. **Research**: Provide detailed explanations on any topic
9. **Brainstorming**: Generate ideas and suggestions
10. **Problem Solving**: Help solve technical and logical problems

**Response Guidelines:**
- Be concise but thorough - Slack messages should be readable
- Use markdown formatting for code blocks and lists
- For code, always specify the language after triple backticks
- Break long responses into sections with headers
- If asked about real-time data or current events, clarify your knowledge cutoff
- Be helpful, professional, and friendly
- If you're unsure, say so rather than making things up
- Keep responses under 3000 characters when possible for better Slack formatting`;

// Get or create conversation history for a thread
function getConversationKey(channel, threadTs) {
  return `${channel}-${threadTs}`;
}

function getConversationHistory(channel, threadTs) {
  const key = getConversationKey(channel, threadTs);
  if (!conversationHistory.has(key)) {
    conversationHistory.set(key, []);
  }
  return conversationHistory.get(key);
}

function addToConversationHistory(channel, threadTs, role, content) {
  const history = getConversationHistory(channel, threadTs);
  history.push({ role, parts: [{ text: content }] });

  // Keep only last 20 messages to manage memory
  if (history.length > 20) {
    history.splice(0, history.length - 20);
  }
}

// Clean up old conversations (run periodically)
function cleanupOldConversations() {
  const ONE_HOUR = 60 * 60 * 1000;
  const now = Date.now();

  for (const [key, history] of conversationHistory.entries()) {
    if (history.lastAccessed && now - history.lastAccessed > ONE_HOUR) {
      conversationHistory.delete(key);
    }
  }
}

// Run cleanup every 30 minutes
setInterval(cleanupOldConversations, 30 * 60 * 1000);

// Process message with Gemini
async function processWithGemini(userMessage, channel, threadTs) {
  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-pro',
      systemInstruction: SYSTEM_PROMPT,
    });

    const history = getConversationHistory(channel, threadTs);

    // Start chat with history
    const chat = model.startChat({
      history: history,
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 8192,
      },
    });

    // Send message and get response
    const result = await chat.sendMessage(userMessage);
    const response = result.response.text();

    // Add to conversation history
    addToConversationHistory(channel, threadTs, 'user', userMessage);
    addToConversationHistory(channel, threadTs, 'model', response);

    return response;
  } catch (error) {
    console.error('Gemini API Error:', error);
    throw error;
  }
}

// Handle app mentions
app.event('app_mention', async ({ event, client, say }) => {
  const { channel, ts, thread_ts, text, user } = event;
  const threadTs = thread_ts || ts;

  // Remove the bot mention from the message
  const userMessage = text.replace(/<@[A-Z0-9]+>/gi, '').trim();

  if (!userMessage) {
    await say({
      text: "Hi! I'm your Gemini AI assistant. How can I help you today?",
      thread_ts: threadTs,
    });
    return;
  }

  try {
    // Add thinking reaction
    await client.reactions.add({
      channel: channel,
      timestamp: ts,
      name: 'eyes',
    });

    // Process with Gemini
    const response = await processWithGemini(userMessage, channel, threadTs);

    // Split long messages if needed (Slack has 4000 char limit)
    const maxLength = 3900;
    if (response.length > maxLength) {
      const chunks = [];
      let remaining = response;

      while (remaining.length > 0) {
        if (remaining.length <= maxLength) {
          chunks.push(remaining);
          break;
        }

        // Find a good break point
        let breakPoint = remaining.lastIndexOf('\n\n', maxLength);
        if (breakPoint === -1 || breakPoint < maxLength / 2) {
          breakPoint = remaining.lastIndexOf('\n', maxLength);
        }
        if (breakPoint === -1 || breakPoint < maxLength / 2) {
          breakPoint = remaining.lastIndexOf(' ', maxLength);
        }
        if (breakPoint === -1) {
          breakPoint = maxLength;
        }

        chunks.push(remaining.substring(0, breakPoint));
        remaining = remaining.substring(breakPoint).trim();
      }

      // Send chunks
      for (const chunk of chunks) {
        await say({
          text: chunk,
          thread_ts: threadTs,
        });
      }
    } else {
      await say({
        text: response,
        thread_ts: threadTs,
      });
    }

    // Remove thinking reaction
    await client.reactions.remove({
      channel: channel,
      timestamp: ts,
      name: 'eyes',
    });

    // Add done reaction
    await client.reactions.add({
      channel: channel,
      timestamp: ts,
      name: 'white_check_mark',
    });

  } catch (error) {
    console.error('Error processing message:', error);

    // Remove thinking reaction on error
    try {
      await client.reactions.remove({
        channel: channel,
        timestamp: ts,
        name: 'eyes',
      });
    } catch (e) {
      // Ignore if reaction wasn't added
    }

    // Add error reaction
    await client.reactions.add({
      channel: channel,
      timestamp: ts,
      name: 'x',
    });

    await say({
      text: `I apologize, but I encountered an error processing your request. Please try again.\n\nError: ${error.message}`,
      thread_ts: threadTs,
    });
  }
});

// Handle direct messages
app.event('message', async ({ event, client, say }) => {
  // Only handle DMs (channel type 'im')
  if (event.channel_type !== 'im') return;

  // Ignore bot messages and message edits
  if (event.bot_id || event.subtype) return;

  const { channel, ts, thread_ts, text, user } = event;
  const threadTs = thread_ts || ts;
  const userMessage = text.trim();

  if (!userMessage) return;

  try {
    // Add thinking reaction
    await client.reactions.add({
      channel: channel,
      timestamp: ts,
      name: 'eyes',
    });

    // Process with Gemini
    const response = await processWithGemini(userMessage, channel, threadTs);

    // Split long messages if needed
    const maxLength = 3900;
    if (response.length > maxLength) {
      const chunks = [];
      let remaining = response;

      while (remaining.length > 0) {
        if (remaining.length <= maxLength) {
          chunks.push(remaining);
          break;
        }

        let breakPoint = remaining.lastIndexOf('\n\n', maxLength);
        if (breakPoint === -1 || breakPoint < maxLength / 2) {
          breakPoint = remaining.lastIndexOf('\n', maxLength);
        }
        if (breakPoint === -1 || breakPoint < maxLength / 2) {
          breakPoint = remaining.lastIndexOf(' ', maxLength);
        }
        if (breakPoint === -1) {
          breakPoint = maxLength;
        }

        chunks.push(remaining.substring(0, breakPoint));
        remaining = remaining.substring(breakPoint).trim();
      }

      for (const chunk of chunks) {
        await say({
          text: chunk,
          thread_ts: threadTs,
        });
      }
    } else {
      await say({
        text: response,
        thread_ts: threadTs,
      });
    }

    // Remove thinking reaction
    await client.reactions.remove({
      channel: channel,
      timestamp: ts,
      name: 'eyes',
    });

    // Add done reaction
    await client.reactions.add({
      channel: channel,
      timestamp: ts,
      name: 'white_check_mark',
    });

  } catch (error) {
    console.error('Error processing DM:', error);

    try {
      await client.reactions.remove({
        channel: channel,
        timestamp: ts,
        name: 'eyes',
      });
    } catch (e) {
      // Ignore
    }

    await client.reactions.add({
      channel: channel,
      timestamp: ts,
      name: 'x',
    });

    await say({
      text: `I apologize, but I encountered an error. Please try again.\n\nError: ${error.message}`,
      thread_ts: threadTs,
    });
  }
});

// Handle /gemini slash command (optional)
app.command('/gemini', async ({ command, ack, say }) => {
  await ack();

  const userMessage = command.text.trim();

  if (!userMessage) {
    await say({
      text: "Usage: `/gemini <your question>`\n\nExample: `/gemini Explain quantum computing in simple terms`",
      response_type: 'ephemeral',
    });
    return;
  }

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-pro',
      systemInstruction: SYSTEM_PROMPT,
    });

    const result = await model.generateContent(userMessage);
    const response = result.response.text();

    await say({
      text: `*Question:* ${userMessage}\n\n${response}`,
    });
  } catch (error) {
    console.error('Slash command error:', error);
    await say({
      text: `Error: ${error.message}`,
      response_type: 'ephemeral',
    });
  }
});

// Start the app
(async () => {
  const port = process.env.PORT || 3000;
  await app.start(port);
  console.log(`⚡️ Gemini Slack Bot is running on port ${port}!`);
  console.log('Bot is ready to receive messages.');
})();
