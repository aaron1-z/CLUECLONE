// Popup script for Clueso extension

const API_URL_KEY = 'clueso_api_url';
const TOKEN_KEY = 'clueso_token';

interface AuthConfig {
  apiUrl: string;
  token: string;
}

async function getAuthConfig(): Promise<AuthConfig | null> {
  const result = await chrome.storage.sync.get([API_URL_KEY, TOKEN_KEY]);
  if (result[API_URL_KEY] && result[TOKEN_KEY]) {
    return {
      apiUrl: result[API_URL_KEY],
      token: result[TOKEN_KEY],
    };
  }
  return null;
}

async function saveAuthConfig(apiUrl: string, token: string) {
  await chrome.storage.sync.set({
    [API_URL_KEY]: apiUrl,
    [TOKEN_KEY]: token,
  });
}

async function verifyConnection(apiUrl: string, token: string): Promise<boolean> {
  try {
    const response = await fetch(`${apiUrl}/auth/verify`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.ok && (await response.json()).valid;
  } catch (error) {
    console.error('Connection verification failed:', error);
    return false;
  }
}

async function getFeedbackCount(apiUrl: string, token: string): Promise<number> {
  try {
    const response = await fetch(`${apiUrl}/feedback/stats/summary`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (response.ok) {
      const data = await response.json();
      return data.sentiment?.total || 0;
    }
  } catch (error) {
    console.error('Failed to get feedback count:', error);
  }
  return 0;
}

function showError(message: string) {
  const errorEl = document.getElementById('error-message');
  if (errorEl) {
    errorEl.textContent = message;
    errorEl.classList.remove('hidden');
    setTimeout(() => {
      errorEl.classList.add('hidden');
    }, 5000);
  }
}

async function initPopup() {
  const authSection = document.getElementById('auth-section');
  const mainSection = document.getElementById('main-section');
  const apiUrlInput = document.getElementById('api-url') as HTMLInputElement;
  const tokenInput = document.getElementById('token') as HTMLInputElement;
  const saveAuthBtn = document.getElementById('save-auth');
  const collectFeedbackBtn = document.getElementById('collect-feedback');
  const feedbackCountEl = document.getElementById('feedback-count');

  // Load saved config
  const config = await getAuthConfig();
  if (config) {
    apiUrlInput.value = config.apiUrl;
    tokenInput.value = config.token;

    // Verify connection
    const isValid = await verifyConnection(config.apiUrl, config.token);
    if (isValid) {
      authSection?.classList.add('hidden');
      mainSection?.classList.remove('hidden');

      // Load feedback count
      const count = await getFeedbackCount(config.apiUrl, config.token);
      if (feedbackCountEl) {
        feedbackCountEl.textContent = count.toString();
      }
    }
  }

  // Save auth button
  saveAuthBtn?.addEventListener('click', async () => {
    const apiUrl = apiUrlInput.value.trim();
    const token = tokenInput.value.trim();

    if (!apiUrl || !token) {
      showError('Please fill in both API URL and token');
      return;
    }

    await saveAuthConfig(apiUrl, token);
    const isValid = await verifyConnection(apiUrl, token);

    if (isValid) {
      authSection?.classList.add('hidden');
      mainSection?.classList.remove('hidden');

      const count = await getFeedbackCount(apiUrl, token);
      if (feedbackCountEl) {
        feedbackCountEl.textContent = count.toString();
      }
    } else {
      showError('Invalid token or API URL. Please check your credentials.');
    }
  });

  // Collect feedback button
  collectFeedbackBtn?.addEventListener('click', async () => {
    const config = await getAuthConfig();
    if (!config) {
      showError('Please configure your API connection first');
      return;
    }

    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab.id) {
      showError('Could not get current tab');
      return;
    }

    // Inject content script to show feedback panel
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          // This will be handled by content script
          window.dispatchEvent(new CustomEvent('clueso:show-feedback-panel'));
        },
      });

      // Close popup
      window.close();
    } catch (error) {
      showError('Failed to open feedback panel. Make sure you have permission to access this page.');
    }
  });
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPopup);
} else {
  initPopup();
}

