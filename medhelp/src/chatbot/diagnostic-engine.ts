import { SYMPTOM_DATA, DISCLAIMER } from './symptom-data';

const CHAT_API_URL = 'http://127.0.0.1:8000/api/chat';

export interface ChatMessage {
  role: 'bot' | 'user' | 'system';
  text: string;
  quickReplies?: { label: string; value: string }[];
  isRedFlag?: boolean;
  disclaimer?: string;
}

let onMessageCb: (msg: ChatMessage) => void;
let conversationHistory: { role: string; content: string }[] = [];

export function initChatbot(onMessage: (msg: ChatMessage) => void) {
  onMessageCb = onMessage;
  
  setTimeout(() => {
    onMessageCb({
      role: 'bot',
      text: "Hello! I am your AI Medical Assistant (powered by AIDAR Clinical Engine). How can I help you today? Please describe your symptoms or situation.",
      disclaimer: DISCLAIMER
    });
  }, 500);
}

export async function handleUserInput(input: string) {
  onMessageCb({ role: 'user', text: input });
  conversationHistory.push({ role: 'user', content: input });

  try {
    const response = await fetch(CHAT_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_message: input }),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`Chat API returned ${response.status}`);

    const data = await response.json();
    if (typeof data.reply !== 'string' || !data.reply) {
      throw new Error('Chat API returned no reply.');
    }

    conversationHistory.push({ role: 'assistant', content: data.reply });
    onMessageCb({ role: 'bot', text: data.reply, disclaimer: DISCLAIMER });
    return;
  } catch (error) {
    console.error('Chat API error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    onMessageCb({
      role: 'system',
      text: `${message} Falling back to the local symptom guide.`
    });
  }

  const reply = getLocalDiagnosticResponse(input);
  setTimeout(() => onMessageCb(reply), 600);
}

function getLocalDiagnosticResponse(input: string): ChatMessage {
  const lowerInput = input.toLowerCase();
  let bestMatch: any = null;
  let highestScore = 0;

  for (const key in SYMPTOM_DATA) {
    const category = SYMPTOM_DATA[key];
    let score = 0;
    
    // Make matching smarter (handle typos like "feaver" -> matches "fever" via partials)
    category.keywords.forEach(word => {
      const lowerWord = word.toLowerCase();
      // Exact match gets high score
      if (lowerInput.includes(lowerWord)) score += 3;
      // Partial match (e.g. 'feav' includes 'fev' mostly - let's check for stems)
      else if (lowerWord.length > 4 && lowerInput.includes(lowerWord.substring(0, 4))) score += 1;
    });
    
    // Custom spelling adjustments
    if (key === 'fever' && (lowerInput.includes('feav') || lowerInput.includes('temp'))) score += 3;
    if (key === 'pain' && (lowerInput.includes('hurts') || lowerInput.includes('ache') || lowerInput.includes('piles'))) score += 3;
    if (key === 'digestive' && (lowerInput.includes('stomach') || lowerInput.includes('belly') || lowerInput.includes('puke'))) score += 3;

    if (score > highestScore) {
      highestScore = score;
      bestMatch = category;
    }
  }

  if (bestMatch && highestScore > 0) {
    let responseText = `### Analyzing symptoms for: **${bestMatch.name}** (Offline Mode)\n\n`;
    
    const foundRedFlags = bestMatch.redFlagCombinations.find((combo: string[]) => 
      combo.every(word => lowerInput.includes(word))
    );

    if (foundRedFlags) {
      return {
        role: 'bot',
        text: `⚠️ **CRITICAL ALERT**\n\n${bestMatch.recommendations.severe.action}`,
        isRedFlag: true,
        disclaimer: DISCLAIMER
      };
    }

    responseText += `It sounds like you're experiencing ${bestMatch.name.toLowerCase()}. Here are some clarifying questions:\n\n`;
    bestMatch.questions.forEach((q: string) => responseText += `• ${q}\n`);
    
    responseText += `\n**Recommendations:**\n`;
    responseText += `*   **Self-Care:** ${bestMatch.recommendations.mild.homeCare.join(', ')}\n`;
    responseText += `*   **OTC Relief:** ${bestMatch.recommendations.mild.otc.join(', ')}\n`;

    return {
      role: 'bot',
      text: responseText,
      disclaimer: DISCLAIMER,
      quickReplies: [
        { label: "Check another symptom", value: "I have other symptoms" },
        { label: "Talk to emergency contact", value: "Emergency" }
      ]
    };
  }

  return {
    role: 'bot',
    text: "I'm not exactly sure what's going on, but let's try to figure it out. Could you try using simpler words? Are you feeling any pain, fever, stomach issues, or difficulty breathing? (Connected to Offline Fallback Engine)",
    disclaimer: DISCLAIMER
  };
}
