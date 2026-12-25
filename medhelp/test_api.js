const apiKey = process.env.OPENROUTER_API_KEY;

if (!apiKey) {
  console.error('Set OPENROUTER_API_KEY before running this external API smoke check.');
  process.exit(1);
}

const endpoint = 'https://openrouter.ai/api/v1/chat/completions';

async function main() {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'google/gemini-2.0-flash-lite-preview-02-05:free',
        messages: [{ role: 'user', content: 'hi' }],
        max_tokens: 5
      })
    });

    console.log(`Status: ${response.status}`);
    if (!response.ok) {
      console.error(await response.text());
      process.exitCode = 1;
    } else {
      console.log('OpenRouter request succeeded.');
    }
  } catch (error) {
    console.error('OpenRouter request failed:', error);
    process.exitCode = 1;
  }
}

main();
