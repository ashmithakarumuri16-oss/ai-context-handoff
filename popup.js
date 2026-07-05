const apiKeyInput = document.getElementById('apiKey');
const saveKeyBtn = document.getElementById('saveKeyBtn');
const autoBtn = document.getElementById('autoBtn');
const extractBtn = document.getElementById('extractBtn');
const conversationText = document.getElementById('conversationText');
const generateBtn = document.getElementById('generateBtn');
const statusEl = document.getElementById('status');
const resultText = document.getElementById('resultText');
const downloadBtn = document.getElementById('downloadBtn');

// ---- Load saved API key on popup open ----
chrome.storage.local.get(['groqApiKey'], (data) => {
  if (data.groqApiKey) {
    apiKeyInput.value = data.groqApiKey;
  }
});

saveKeyBtn.addEventListener('click', () => {
  const key = apiKeyInput.value.trim();
  if (!key) {
    setStatus('Please paste a valid API key first.');
    return;
  }
  chrome.storage.local.set({ groqApiKey: key }, () => {
    setStatus('API key saved.');
  });
});

// ---- Extract conversation from the active tab. Returns a Promise<string|null> ----
function extractFromActiveTab() {
  return new Promise((resolve) => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (!tab || !tab.url || !tab.url.includes('claude.ai')) {
        resolve(null);
        return;
      }
      chrome.tabs.sendMessage(tab.id, { action: 'extractConversation' }, (response) => {
        if (chrome.runtime.lastError || !response || !response.success) {
          resolve(null);
          return;
        }
        resolve(response.text);
      });
    });
  });
}

// ---- Manual "1. Extract" button ----
extractBtn.addEventListener('click', async () => {
  setStatus('Reading the page...');
  const text = await extractFromActiveTab();
  if (text) {
    conversationText.value = text;
    setStatus('Extracted. Review the text below, then click Generate.');
  } else {
    setStatus('Could not read the page. Open a claude.ai tab, or paste manually below.');
  }
});

// ---- Core summarization call to Groq. Returns summary string or null on failure. ----
async function summarizeWithGroq(rawText, key) {
  const prompt = `You will be given a raw AI chat conversation transcript. Turn it into a clean, structured "context handoff brief" so that ANOTHER AI assistant (in a fresh conversation, with no memory of this one) can pick up exactly where it left off.

Structure your output using these exact markdown headings:

## Original Goal
## Key Ideas Discussed
## Decisions Made So Far
## Current State / Progress
## Open Questions / Next Steps

Be concise but complete. Do not lose concrete details (names, numbers, technical choices). Start directly with "## Original Goal", no preamble.

Raw conversation transcript:
"""
${rawText}
"""`;

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + key
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [{ role: 'user', content: prompt }]
    })
  });

  const data = await response.json();
  if (data.error) {
    throw new Error(data.error.message || 'Groq API error');
  }
  const summary = data.choices?.[0]?.message?.content;
  if (!summary) {
    throw new Error('Empty response from Groq');
  }
  return summary;
}

// Builds a ready-to-upload file WITHOUT calling any AI API (fallback path).
function buildNoApiHandoff(rawText) {
  return `# Context Handoff (from a previous AI conversation)

INSTRUCTIONS FOR THE AI READING THIS FILE:
Read the raw conversation transcript below. Then produce a structured summary
of it using these headings before continuing to help the user: Original Goal,
Key Ideas Discussed, Decisions Made So Far, Current State / Progress, and
Open Questions / Next Steps. After that, continue helping the user from
exactly where this transcript leaves off.

---
RAW CONVERSATION TRANSCRIPT:
---

${rawText}
`;
}

function downloadResult() {
  const blob = new Blob([resultText.value], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const filename = `ai-context-handoff-${Date.now()}.md`;
  chrome.downloads.download({ url, filename, saveAs: true }, () => {
    setStatus('Downloaded. Upload this file into your next AI chat.');
  });
}

// ---- Manual "2. Generate" button ----
generateBtn.addEventListener('click', async () => {
  const key = apiKeyInput.value.trim();
  const rawText = conversationText.value.trim();

  if (!rawText) {
    setStatus('Extract or paste a conversation first.');
    return;
  }

  if (!key) {
    resultText.value = buildNoApiHandoff(rawText);
    downloadBtn.disabled = false;
    setStatus('No API key set — built a ready-to-upload file instead.');
    return;
  }

  setStatus('Generating handoff summary...');
  generateBtn.disabled = true;

  try {
    resultText.value = await summarizeWithGroq(rawText, key);
    downloadBtn.disabled = false;
    setStatus('Done! Review below, then download.');
  } catch (err) {
    resultText.value = buildNoApiHandoff(rawText);
    downloadBtn.disabled = false;
    setStatus('API error (' + err.message + ') — used no-API fallback instead.');
  } finally {
    generateBtn.disabled = false;
  }
});

// ---- ONE-CLICK: Extract + Summarize + Download, all in one go ----
autoBtn.addEventListener('click', async () => {
  autoBtn.disabled = true;
  setStatus('Reading the full conversation from the tab...');

  const text = await extractFromActiveTab();
  if (!text) {
    setStatus('Could not read the page. Open a claude.ai conversation tab and try again.');
    autoBtn.disabled = false;
    return;
  }
  conversationText.value = text;

  const key = apiKeyInput.value.trim();

  if (!key) {
    setStatus('No API key set — building a ready-to-upload file (no summarizing) and downloading...');
    resultText.value = buildNoApiHandoff(text);
    downloadBtn.disabled = false;
    downloadResult();
    autoBtn.disabled = false;
    return;
  }

  setStatus('Summarizing the full conversation...');
  try {
    resultText.value = await summarizeWithGroq(text, key);
    setStatus('Summarized. Downloading now...');
  } catch (err) {
    resultText.value = buildNoApiHandoff(text);
    setStatus('API error (' + err.message + ') — used no-API fallback. Downloading now...');
  }

  downloadBtn.disabled = false;
  downloadResult();
  autoBtn.disabled = false;
});

// ---- Manual "3. Download" button ----
downloadBtn.addEventListener('click', downloadResult);

function setStatus(msg) {
  statusEl.textContent = msg;
}
