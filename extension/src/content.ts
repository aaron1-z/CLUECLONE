// Content script for Clueso extension

let feedbackPanel: HTMLDivElement | null = null;

interface AuthConfig {
  apiUrl: string;
  token: string;
}

async function getAuthConfig(): Promise<AuthConfig | null> {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['clueso_api_url', 'clueso_token'], (result) => {
      if (result.clueso_api_url && result.clueso_token) {
        resolve({
          apiUrl: result.clueso_api_url,
          token: result.clueso_token,
        });
      } else {
        resolve(null);
      }
    });
  });
}

function createFeedbackPanel(): HTMLDivElement {
  const panel = document.createElement('div');
  panel.id = 'clueso-feedback-panel';
  panel.innerHTML = `
    <div class="clueso-panel-overlay"></div>
    <div class="clueso-panel-content">
      <div class="clueso-panel-header">
        <h2>Submit Feedback</h2>
        <button class="clueso-panel-close" id="clueso-close-btn">×</button>
      </div>
      <form id="clueso-feedback-form">
        <div class="clueso-form-group">
          <label for="clueso-title">Title (optional)</label>
          <input type="text" id="clueso-title" placeholder="Brief title for your feedback" />
        </div>
        <div class="clueso-form-group">
          <label for="clueso-content">Feedback *</label>
          <textarea id="clueso-content" rows="5" required placeholder="Describe your feedback..."></textarea>
        </div>
        <div class="clueso-form-group">
          <label for="clueso-category">Category</label>
          <select id="clueso-category">
            <option value="">Select category</option>
            <option value="bug">Bug</option>
            <option value="feature-request">Feature Request</option>
            <option value="improvement">Improvement</option>
            <option value="question">Question</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div class="clueso-form-actions">
          <button type="button" class="clueso-btn-secondary" id="clueso-cancel-btn">Cancel</button>
          <button type="submit" class="clueso-btn-primary" id="clueso-submit-btn">Submit</button>
        </div>
        <div id="clueso-error-message" class="clueso-error hidden"></div>
      </form>
    </div>
  `;

  // Add styles
  const style = document.createElement('style');
  style.textContent = `
    #clueso-feedback-panel {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 999999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .clueso-panel-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(4px);
    }
    .clueso-panel-content {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border-radius: 12px;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
      width: 90%;
      max-width: 500px;
      max-height: 90vh;
      overflow-y: auto;
    }
    .clueso-panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 24px;
      border-bottom: 1px solid #e5e7eb;
    }
    .clueso-panel-header h2 {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      color: #111827;
    }
    .clueso-panel-close {
      background: none;
      border: none;
      font-size: 28px;
      color: #6b7280;
      cursor: pointer;
      padding: 0;
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 6px;
      transition: background 0.2s;
    }
    .clueso-panel-close:hover {
      background: #f3f4f6;
    }
    #clueso-feedback-form {
      padding: 24px;
    }
    .clueso-form-group {
      margin-bottom: 20px;
    }
    .clueso-form-group label {
      display: block;
      font-size: 14px;
      font-weight: 500;
      color: #374151;
      margin-bottom: 8px;
    }
    .clueso-form-group input,
    .clueso-form-group textarea,
    .clueso-form-group select {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid #d1d5db;
      border-radius: 6px;
      font-size: 14px;
      font-family: inherit;
      transition: border-color 0.2s;
    }
    .clueso-form-group input:focus,
    .clueso-form-group textarea:focus,
    .clueso-form-group select:focus {
      outline: none;
      border-color: #0ea5e9;
      box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.1);
    }
    .clueso-form-group textarea {
      resize: vertical;
      min-height: 100px;
    }
    .clueso-form-actions {
      display: flex;
      gap: 12px;
      justify-content: flex-end;
      margin-top: 24px;
    }
    .clueso-btn-primary,
    .clueso-btn-secondary {
      padding: 10px 20px;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s;
      border: none;
    }
    .clueso-btn-primary {
      background: #0ea5e9;
      color: white;
    }
    .clueso-btn-primary:hover {
      background: #0284c7;
    }
    .clueso-btn-primary:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .clueso-btn-secondary {
      background: #f3f4f6;
      color: #374151;
    }
    .clueso-btn-secondary:hover {
      background: #e5e7eb;
    }
    .clueso-error {
      margin-top: 16px;
      padding: 12px;
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      border-radius: 6px;
      font-size: 14px;
    }
    .clueso-error.hidden {
      display: none;
    }
  `;
  document.head.appendChild(style);

  return panel;
}

function showFeedbackPanel() {
  if (feedbackPanel) {
    feedbackPanel.remove();
  }

  feedbackPanel = createFeedbackPanel();
  document.body.appendChild(feedbackPanel);

  const closeBtn = document.getElementById('clueso-close-btn');
  const cancelBtn = document.getElementById('clueso-cancel-btn');
  const form = document.getElementById('clueso-feedback-form') as HTMLFormElement;
  const errorEl = document.getElementById('clueso-error-message');

  const close = () => {
    if (feedbackPanel) {
      feedbackPanel.remove();
      feedbackPanel = null;
    }
  };

  closeBtn?.addEventListener('click', close);
  cancelBtn?.addEventListener('click', close);

  // Close on overlay click
  const overlay = feedbackPanel.querySelector('.clueso-panel-overlay');
  overlay?.addEventListener('click', close);

  // Handle form submission
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const config = await getAuthConfig();
    if (!config) {
      if (errorEl) {
        errorEl.textContent = 'Please configure the extension first';
        errorEl.classList.remove('hidden');
      }
      return;
    }

    const titleInput = document.getElementById('clueso-title') as HTMLInputElement;
    const contentInput = document.getElementById('clueso-content') as HTMLTextAreaElement;
    const categoryInput = document.getElementById('clueso-category') as HTMLSelectElement;
    const submitBtn = document.getElementById('clueso-submit-btn') as HTMLButtonElement;

    const title = titleInput.value.trim();
    const content = contentInput.value.trim();
    const category = categoryInput.value;

    if (!content) {
      if (errorEl) {
        errorEl.textContent = 'Please enter your feedback';
        errorEl.classList.remove('hidden');
      }
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';

    if (errorEl) {
      errorEl.classList.add('hidden');
    }

    try {
      const response = await fetch(`${config.apiUrl}/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${config.token}`,
        },
        body: JSON.stringify({
          url: window.location.href,
          title: title || undefined,
          content,
          category: category || undefined,
        }),
      });

      if (response.ok) {
        close();
        // Show success notification
        const notification = document.createElement('div');
        notification.style.cssText = `
          position: fixed;
          top: 20px;
          right: 20px;
          background: #10b981;
          color: white;
          padding: 16px 20px;
          border-radius: 8px;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
          z-index: 1000000;
          font-size: 14px;
          font-weight: 500;
        `;
        notification.textContent = 'Feedback submitted successfully!';
        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 3000);
      } else {
        const error = await response.json();
        if (errorEl) {
          errorEl.textContent = error.error || 'Failed to submit feedback';
          errorEl.classList.remove('hidden');
        }
      }
    } catch (error) {
      if (errorEl) {
        errorEl.textContent = 'Network error. Please try again.';
        errorEl.classList.remove('hidden');
      }
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit';
    }
  });
}

// Listen for show panel event
window.addEventListener('clueso:show-feedback-panel', showFeedbackPanel);

