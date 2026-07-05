// This script runs inside the claude.ai tab.
// It listens for a request from the popup, then reads the conversation text.

function extractConversationText() {
  // Try selectors in priority order. Use the FIRST one that actually matches
  // real content — do not mix results from multiple selectors together,
  // since that causes duplicated/jumbled text.
  const candidateSelectors = [
    '[data-testid="user-message"], .font-claude-message',
    '[data-testid="chat-message"]',
    'main [class*="message"]'
  ];

  for (const selector of candidateSelectors) {
    const nodes = document.querySelectorAll(selector);
    if (nodes.length > 0) {
      const turns = [];
      nodes.forEach((node) => {
        const text = node.innerText.trim();
        if (text) turns.push(text);
      });
      if (turns.length > 0) {
        return turns.join('\n\n---\n\n');
      }
    }
  }

  // Fallback: grab all visible text inside <main>.
  const main = document.querySelector('main');
  if (main && main.innerText.trim()) {
    return main.innerText.trim();
  }

  // Last resort: whole page text.
  return document.body.innerText.trim();
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractConversation') {
    try {
      const text = extractConversationText();
      sendResponse({ success: true, text });
    } catch (err) {
      sendResponse({ success: false, error: String(err) });
    }
  }
  // Required so sendResponse works asynchronously in Manifest V3
  return true;
});
