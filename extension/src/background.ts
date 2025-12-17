// Background service worker for Clueso extension

chrome.runtime.onInstalled.addListener(() => {
  console.log('Clueso extension installed');
});

// Handle messages from content scripts or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'getAuthConfig') {
    chrome.storage.sync.get(['clueso_api_url', 'clueso_token'], (result) => {
      sendResponse({
        apiUrl: result.clueso_api_url,
        token: result.clueso_token,
      });
    });
    return true; // Will respond asynchronously
  }
});

