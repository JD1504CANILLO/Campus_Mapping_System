// User Feedback & Campus Incident Reporting Manager

const Feedback = {
  currentRating: 5,

  init() {
    this.bindEvents();
  },

  bindEvents() {
    const form = document.getElementById('feedback-submit-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleSubmit();
      });
    }

    // Star rating buttons
    const stars = document.querySelectorAll('.star-rating-btn');
    stars.forEach(star => {
      star.addEventListener('click', (e) => {
        const rating = parseInt(e.currentTarget.getAttribute('data-rating'));
        this.setRating(rating);
      });
    });
  },

  setRating(rating) {
    this.currentRating = rating;
    const stars = document.querySelectorAll('.star-rating-btn');
    stars.forEach((s, i) => {
      if (i < rating) {
        s.style.color = '#f59e0b'; // Gold active
      } else {
        s.style.color = '#cbd5e1'; // Gray inactive
      }
    });
  },

  openForLocation(locationId, locationName) {
    const locSelect = document.getElementById('feedback-location-select');
    if (locSelect) {
      locSelect.value = locationId || '';
    }
    const subjInput = document.getElementById('feedback-subject-input');
    if (subjInput && locationName) {
      subjInput.value = `Inquiry / Report regarding ${locationName}`;
    }

    // Pre-fill user info if logged in
    if (API.currentUser) {
      const nameInput = document.getElementById('feedback-user-name');
      const emailInput = document.getElementById('feedback-user-email');
      if (nameInput) nameInput.value = API.currentUser.full_name;
      if (emailInput) emailInput.value = API.currentUser.email;
    }

    window.App.openModal('feedback-modal');
  },

  async handleSubmit() {
    const locSelect = document.getElementById('feedback-location-select');
    const subjInput = document.getElementById('feedback-subject-input');
    const msgInput = document.getElementById('feedback-message-input');
    const nameInput = document.getElementById('feedback-user-name');
    const emailInput = document.getElementById('feedback-user-email');

    if (!subjInput.value.trim() || !msgInput.value.trim()) {
      window.App.notify('Please fill out both the Subject and Message.', 'warning');
      return;
    }

    const payload = {
      location_id: locSelect.value ? Number(locSelect.value) : null,
      subject: subjInput.value.trim(),
      message: msgInput.value.trim(),
      rating: this.currentRating,
      user_name: nameInput ? nameInput.value.trim() : '',
      user_email: emailInput ? emailInput.value.trim() : ''
    };

    try {
      window.App.setLoading(true, 'Submitting report to campus administration...');
      const response = await API.submitFeedback(payload);

      if (!response.success) {
        throw new Error(response.error || 'Failed to submit feedback.');
      }

      window.App.notify(response.message || 'Report submitted successfully!', 'success');
      window.App.closeModal('feedback-modal');

      // Clear form
      subjInput.value = '';
      msgInput.value = '';

      // Reload feedback tab if visible
      this.loadFeedbackTab();
    } catch (err) {
      window.App.notify(err.message, 'error');
    } finally {
      window.App.setLoading(false);
    }
  },

  async loadFeedbackTab() {
    const container = document.getElementById('feedback-list-container');
    if (!container) return;

    try {
      const response = await API.getFeedback();
      const list = response.feedback || [];

      if (list.length === 0) {
        container.innerHTML = `
          <div style="text-align: center; padding: 40px; background: white; border-radius: 12px; border: 1px dashed #cbd5e1;">
            <p style="color: #64748b;">No recent reports submitted yet.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = list.map(item => {
        const statusColors = {
          pending: '#f59e0b',
          under_review: '#3b82f6',
          resolved: '#10b981',
          archived: '#64748b'
        };
        const color = statusColors[item.status] || '#64748b';

        return `
          <div style="background: white; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; margin-bottom: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
              <div>
                <span style="background: ${color}; color: white; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; padding: 2px 8px; border-radius: 999px;">
                  ${item.status.replace('_', ' ')}
                </span>
                ${item.location_name ? `<span style="font-size: 0.8rem; font-weight: 600; color: #166534; margin-left: 8px;">📍 ${item.location_name}</span>` : ''}
              </div>
              <div style="color: #f59e0b; font-size: 0.85rem;">
                ${'★'.repeat(item.rating || 5)}${'☆'.repeat(5 - (item.rating || 5))}
              </div>
            </div>
            <h4 style="font-size: 0.95rem; font-weight: 700; color: #0f172a; margin-bottom: 4px;">${item.subject}</h4>
            <p style="font-size: 0.85rem; color: #475569; margin-bottom: 8px; line-height: 1.4;">${item.message}</p>
            <div style="font-size: 0.75rem; color: #94a3b8; display: flex; justify-content: space-between;">
              <span>Submitted by: <strong>${item.submitter_name}</strong></span>
              <span>${new Date(item.created_at).toLocaleDateString()}</span>
            </div>
            ${item.admin_response ? `
              <div style="background: #f0fdf4; border-left: 3px solid #16a34a; padding: 8px 12px; margin-top: 10px; border-radius: 4px; font-size: 0.8rem; color: #14532d;">
                <strong>Administration Response:</strong> ${item.admin_response}
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    } catch (err) {
      console.error('Failed to load feedback:', err);
    }
  }
};

window.Feedback = Feedback;
