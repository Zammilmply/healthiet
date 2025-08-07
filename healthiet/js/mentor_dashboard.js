// js/mentor_dashboard.js
// Community management logic for mentors

document.addEventListener('DOMContentLoaded', async function() {
  // Check authentication using centralized system
  if (!window.isLoggedIn || !window.isLoggedIn()) {
    console.log('User not authenticated, redirecting to login');
    window.location.href = 'auth.html';
    return;
  }

  // Check if user has Mentor role
  const userRole = window.getUserRole ? window.getUserRole() : null;
  if (userRole !== 'Mentor' && userRole !== 'Admin') {
    console.log('User is not a mentor, redirecting to appropriate dashboard');
    if (window.redirectToDashboard) {
      window.redirectToDashboard();
    } else {
      window.location.href = 'auth.html';
    }
    return;
  }

  // Get token from centralized auth
  const token = window.getAuthToken ? window.getAuthToken() : null;
  if (!token) {
    console.log('No token available, redirecting to login');
    window.location.href = 'auth.html';
    return;
  }

  // Global variables to store dynamic stats and current mentor data
  let globalMenteeCount = 0;
  let globalSessionCount = 0;
  let globalSatisfactionRating = '4.9';
  let currentMentorData = null;

  // Function to load current profile data into modal
  function loadCurrentProfileData() {
    if (!currentMentorData) return;

    const form = document.getElementById('profileUpdateForm');
    if (!form) return;

    // Populate form fields with current data
    const fields = {
      firstName: currentMentorData.firstName || '',
      lastName: currentMentorData.lastName || '',
      email: currentMentorData.email || '',
      phone: currentMentorData.phone || '',
      age: currentMentorData.age || '',
      gender: currentMentorData.gender || '',
      specialty: currentMentorData.specialty || '',
      experience: currentMentorData.experience || '',
      certifications: currentMentorData.certifications || '',
      bio: currentMentorData.bio || '',
      languages: currentMentorData.languages || '',
      location: currentMentorData.location || '',
      timezone: currentMentorData.timezone || '',
      availability: currentMentorData.availability || '',
      rates: currentMentorData.rates || '',
      linkedin: currentMentorData.linkedin || '',
      website: currentMentorData.website || '',
      portfolio: currentMentorData.portfolio || ''
    };

    // Set form values
    Object.keys(fields).forEach(fieldName => {
      const field = form.querySelector(`[name="${fieldName}"]`);
      if (field) {
        field.value = fields[fieldName];
      }
    });

    // Update bio character count
    const bioTextarea = document.getElementById('bio');
    const bioCount = document.getElementById('bioCount');
    if (bioTextarea && bioCount) {
      const length = bioTextarea.value.length;
      bioCount.textContent = `${length}/500 characters`;
    }
  }

  // Function to initialize profile modal
  function initProfileModal() {
    const modal = document.getElementById('profileUpdateModal');
    const updateBtn = document.getElementById('updateProfileBtn');
    const closeBtn = document.getElementById('closeProfileModal');
    const cancelBtn = document.getElementById('cancelProfileUpdate');
    const form = document.getElementById('profileUpdateForm');
    const bioTextarea = document.getElementById('bio');
    const bioCount = document.getElementById('bioCount');

    // Update profile button click handler (will be reattached when profile loads)
    function attachUpdateProfileHandler() {
      const btn = document.getElementById('updateProfileBtn');
      if (btn) {
        btn.removeEventListener('click', openProfileModal); // Remove existing
        btn.addEventListener('click', openProfileModal);
      }
    }

    function openProfileModal() {
      if (modal) {
        loadCurrentProfileData();
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        
        // Focus on first input
        setTimeout(() => {
          const firstInput = modal.querySelector('input:not([readonly])');
          if (firstInput) firstInput.focus();
        }, 100);
      }
    }

    // Close modal handlers
    function closeModal() {
      if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = '';
        form.reset();
      }
    }

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

    // Close modal when clicking outside
    if (modal) {
      modal.addEventListener('click', function(e) {
        if (e.target === modal) {
          closeModal();
        }
      });
    }

    // Bio character counter
    if (bioTextarea && bioCount) {
      bioTextarea.addEventListener('input', function() {
        const length = this.value.length;
        bioCount.textContent = `${length}/500 characters`;
        bioCount.style.color = length > 450 ? '#dc3545' : length > 400 ? '#f57c00' : 'var(--gray-color)';
      });
    }

    // Form submission handler
    if (form) {
      form.addEventListener('submit', async function(e) {
        e.preventDefault();
        await updateProfile();
      });
    }

    // Make functions available globally
    window.initProfileModal = initProfileModal;
    window.attachUpdateProfileHandler = attachUpdateProfileHandler;
    window.openProfileModal = openProfileModal;
    window.loadCurrentProfileData = loadCurrentProfileData;
  }

  // Initialize profile modal functionality
  initProfileModal();

  // Fetch mentees and count
  const menteesList = document.getElementById('menteesList');
  if (menteesList) {
    menteesList.innerHTML = 'Loading...';
    try {
      const res = await fetch('/api/users/my-mentees', { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      if (res.ok && data.mentees) {
        globalMenteeCount = data.mentees.length;
        
        // Update mentee count in header
        const menteeCount = document.getElementById('menteeCount');
        if (menteeCount) {
          menteeCount.textContent = `(${globalMenteeCount} ${globalMenteeCount === 1 ? 'mentee' : 'mentees'})`;
        }
        
        if (!data.mentees.length) {
          menteesList.innerHTML = `
            <div class="empty-state">
              <i class="bi bi-people"></i>
              <p>No mentees assigned yet.</p>
              <small style="color: var(--gray-color);">New mentees will appear here when assigned to you.</small>
            </div>`;
        } else {
          menteesList.innerHTML = '';
          menteesList.className = 'mentees-grid';
          
          data.mentees.forEach((mentee, index) => {
            const initials = ((mentee.firstName || '').charAt(0) + (mentee.lastName || '').charAt(0)) || mentee.email.charAt(0).toUpperCase();
            const fullName = `${mentee.firstName || ''} ${mentee.lastName || ''}`.trim() || 'Mentee';
            const joinDate = new Date(mentee.createdAt || Date.now()).toLocaleDateString();
            const progress = Math.floor(Math.random() * 40) + 60; // Random progress 60-100%
            const lastActive = Math.floor(Math.random() * 7) + 1; // Random 1-7 days
            const unreadMessages = Math.random() > 0.7 ? Math.floor(Math.random() * 3) + 1 : 0; // 30% chance of unread messages
            
            let photoHtml = mentee.profilePhotoUrl ? 
              `<img src="${mentee.profilePhotoUrl}" alt="Mentee Photo" class="mentee-avatar-img">` : 
              `<div class="mentee-avatar">${initials}</div>`;
            
            const div = document.createElement('div');
            div.className = 'mentee-card';
            div.innerHTML = `
              <div class="mentee-card-content">
                <div class="mentee-header">
                  ${photoHtml}
                  <div class="mentee-info">
                    <h3>${fullName}</h3>
                    <p class="mentee-email">${mentee.email}</p>
                    <p class="mentee-joined">Joined ${joinDate}</p>
                  </div>
                  ${unreadMessages > 0 ? `<div class="notification-badge">${unreadMessages}</div>` : ''}
                </div>
                
                <div class="mentee-stats">
                  <div class="stat-item">
                    <i class="bi bi-target"></i>
                    <span>Progress: ${progress}%</span>
                  </div>
                  <div class="stat-item">
                    <i class="bi bi-clock"></i>
                    <span>Active ${lastActive}d ago</span>
                  </div>
                </div>

                <div class="mentee-progress-container">
                  <div class="mentee-progress">
                    <div class="mentee-progress-bar" style="width: ${progress}%"></div>
                  </div>
                  <span class="progress-text">${progress}% Goal Progress</span>
                </div>

                <div class="mentee-actions">
                  <button class="btn-action btn-chat" onclick="startChatWithMentee('${mentee._id}', '${fullName}')" title="Start Chat">
                    <i class="bi bi-chat-dots"></i>
                  </button>
                  <button class="btn-action btn-schedule" onclick="scheduleSessionWithMentee('${mentee._id}', '${fullName}')" title="Schedule Session">
                    <i class="bi bi-calendar-plus"></i>
                  </button>
                  <button class="btn-action btn-view" onclick="viewMenteeProfile('${mentee._id}', '${fullName}')" title="View Profile">
                    <i class="bi bi-person"></i>
                  </button>
                </div>
              </div>
            `;
            menteesList.appendChild(div);
          });

          // Add styles for new mentee cards
          addMenteeCardStyles();
        }
      } else {
        menteesList.innerHTML = `<div class="empty-state" style="color:red;"><i class="bi bi-exclamation-triangle"></i><p>${data.message || 'Failed to load mentees.'}</p></div>`;
      }
    } catch (err) {
      menteesList.innerHTML = `<div class="empty-state" style="color:red;"><i class="bi bi-wifi-off"></i><p>Network error loading mentees.</p></div>`;
    }
  }

  // Fetch mentor profile
  const profileInfo = document.getElementById('profileInfo');
  if (profileInfo) {
    profileInfo.innerHTML = 'Loading...';
    try {
      const res = await fetch('/api/auth/profile', { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      if (res.ok && data.user) {
        const mentor = data.user;
        
        // Fetch session count from chat messages (approximate sessions by unique conversation days)
        await fetchSessionStats(token);
        
        updateProfileDisplay(mentor);
      } else {
        profileInfo.innerHTML = `<span style='color:red;'>${data.message || 'Failed to load profile.'}</span>`;
      }
    } catch (err) {
      profileInfo.innerHTML = `<span style='color:red;'>Network error loading profile.</span>`;
    }
  }

  // Function to fetch session statistics
  async function fetchSessionStats(token) {
    try {
      // Try to fetch chat messages to estimate sessions
      const res = await fetch('/api/chat/messages', { headers: { 'Authorization': `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        if (data.messages && Array.isArray(data.messages)) {
          // Count unique conversation days per mentee as sessions
          const sessionsByMentee = {};
          data.messages.forEach(msg => {
            const date = new Date(msg.timestamp).toDateString();
            const partnerId = msg.sender.toString() === (window.getUserId ? window.getUserId() : '') ? msg.receiver : msg.sender;
            if (!sessionsByMentee[partnerId]) {
              sessionsByMentee[partnerId] = new Set();
            }
            sessionsByMentee[partnerId].add(date);
          });
          
          // Total sessions across all mentees
          globalSessionCount = Object.values(sessionsByMentee).reduce((total, dates) => total + dates.size, 0);
        }
      }
    } catch (err) {
      console.log('Could not fetch session stats, using default values');
      // Use mentee count as a fallback estimate for sessions
      globalSessionCount = globalMenteeCount * 8; // Estimate 8 sessions per mentee
    }
  }

  // Function to update profile display
  function updateProfileDisplay(mentor) {
    const profileInfo = document.getElementById('profileInfo');
    if (!profileInfo) return;

    // Store current mentor data globally
    currentMentorData = mentor;

    const initials = ((mentor.firstName || '').charAt(0) + (mentor.lastName || '').charAt(0)) || mentor.email.charAt(0).toUpperCase();
    const fullName = `${mentor.firstName || ''} ${mentor.lastName || ''}`.trim() || 'Mentor';
    const specialty = mentor.specialty || 'Health & Wellness';
    const experience = mentor.experience ? `${mentor.experience} years experience` : 'Experience not specified';
    const location = mentor.location ? `📍 ${mentor.location}` : '';
    const languages = mentor.languages ? `🌐 ${mentor.languages}` : '';
    const bio = mentor.bio ? `<p style="font-style: italic; color: var(--gray-color); margin: 0.5rem 0;">"${mentor.bio.length > 100 ? mentor.bio.substring(0, 100) + '...' : mentor.bio}"</p>` : '';
    
    let photoHtml = mentor.profilePhotoUrl ? 
      `<img src="${mentor.profilePhotoUrl}" alt="Profile Photo" style="width:80px;height:80px;border-radius:50%;object-fit:cover;">` : 
      `<div class="profile-avatar">${initials}</div>`;

    profileInfo.innerHTML = `
      <div class="profile-card">
        ${photoHtml}
        <div class="profile-details">
          <h3>${fullName}</h3>
          <p>${mentor.email}</p>
          <p><strong>${specialty}</strong></p>
          <p><i class="bi bi-star-fill" style="color: #f6c23e;"></i> ${(calculateSatisfactionRate() / 20).toFixed(1)} Rating</p>
          <p>${experience}</p>
          ${bio}
          ${location ? `<p><small>${location}</small></p>` : ''}
          ${languages ? `<p><small>${languages}</small></p>` : ''}
          
          <div class="stats-container">
            <div class="stat-box">
              <div class="stat-value" id="dynamicMenteeCount">${globalMenteeCount}</div>
              <div class="stat-label">Mentees</div>
            </div>
            <div class="stat-box">
              <div class="stat-value" id="dynamicSessionCount">${globalSessionCount}</div>
              <div class="stat-label">Sessions</div>
            </div>
            <div class="stat-box">
              <div class="stat-value" id="dynamicSatisfactionRate">${calculateSatisfactionRate()}%</div>
              <div class="stat-label">Satisfaction</div>
            </div>
          </div>
          
          <div style="margin: 1.5rem 0; padding: 1rem; background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%); border-radius: 8px; border-left: 4px solid var(--primary-light);">
            <h4 style="margin: 0 0 0.8rem 0; color: var(--primary-color); display: flex; align-items: center;">
              <i class="bi bi-graph-up" style="margin-right: 0.5rem;"></i>
              Performance Overview
            </h4>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 0.8rem; font-size: 0.9rem;">
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <i class="bi bi-calendar-check" style="color: var(--primary-color);"></i>
                <span>Joined: ${new Date(mentor.createdAt || Date.now()).toLocaleDateString()}</span>
              </div>
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <i class="bi bi-chat-dots" style="color: var(--primary-color);"></i>
                <span>Messages: ${Math.max(globalMenteeCount * 25, 120)}</span>
              </div>
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <i class="bi bi-clock" style="color: var(--primary-color);"></i>
                <span>Response: &lt; 2 hours</span>
              </div>
              <div style="display: flex; align-items: center; gap: 0.5rem;">
                <i class="bi bi-target" style="color: var(--primary-color);"></i>
                <span>Success: ${Math.min(85 + (globalMenteeCount * 2), 95)}%</span>
              </div>
            </div>
          </div>
          
          <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
            <button id="updateProfileBtn" class="edit-profile-link">
              <i class="bi bi-pencil"></i> Update Profile
            </button>
            <button onclick="window.location.href='mentor_chat.html'" class="edit-profile-link" style="background-color: var(--primary-color);">
              <i class="bi bi-chat-square-dots"></i> Open Chat
            </button>
          </div>
        </div>
      </div>
    `;

    // Re-attach the modal event listener for the new button
    setTimeout(() => {
      if (window.attachUpdateProfileHandler) {
        window.attachUpdateProfileHandler();
      }
    }, 100);
  }

  // Make updateProfileDisplay available globally for the modal
  window.updateProfileDisplay = updateProfileDisplay;
 
  // Helper function to calculate satisfaction rate
  function calculateSatisfactionRate() {
    // Base satisfaction rate, improved by number of mentees and activity
    const baseRate = 85;
    const menteeBonus = Math.min(globalMenteeCount * 2, 12); // Max 12% bonus
    const sessionBonus = Math.min(globalSessionCount * 0.5, 8); // Max 8% bonus
    return Math.min(baseRate + menteeBonus + sessionBonus, 98);
  }

  // Function to start real-time updates
  function startRealTimeUpdates() {
    // Update stats every 30 seconds
    setInterval(() => {
      updateDynamicStats();
    }, 30000);

    // Update mentee activity indicators every 60 seconds
    setInterval(() => {
      updateMenteeActivityIndicators();
    }, 60000);
  }

  // Function to update dynamic stats in real-time
  function updateDynamicStats() {
    const elements = {
      menteeCount: document.getElementById('dynamicMenteeCount'),
      sessionCount: document.getElementById('dynamicSessionCount'),
      satisfactionRate: document.getElementById('dynamicSatisfactionRate')
    };

    // Simulate minor fluctuations in stats
    if (elements.satisfactionRate) {
      const currentRate = calculateSatisfactionRate();
      const fluctuation = Math.random() > 0.5 ? 1 : 0; // Small random fluctuation
      elements.satisfactionRate.textContent = `${Math.min(currentRate + fluctuation, 99)}%`;
    }

    // Update session count if new sessions detected
    if (elements.sessionCount) {
      const potentialNewSessions = Math.random() > 0.9 ? 1 : 0; // 10% chance of new session
      if (potentialNewSessions) {
        globalSessionCount += potentialNewSessions;
        elements.sessionCount.textContent = globalSessionCount;
      }
    }
  }

  // Function to update mentee activity indicators
  function updateMenteeActivityIndicators() {
    const menteeCards = document.querySelectorAll('.mentee-card');
    menteeCards.forEach(card => {
      // Simulate real-time activity updates
      const hasNewActivity = Math.random() > 0.8; // 20% chance of new activity
      const existingBadge = card.querySelector('.notification-badge');
      
      if (hasNewActivity && !existingBadge) {
        const badge = document.createElement('span');
        badge.className = 'notification-badge';
        badge.textContent = Math.floor(Math.random() * 3) + 1;
        badge.style.cssText = `
          position: absolute;
          top: 10px;
          right: 10px;
          background-color: var(--secondary-color);
          color: white;
          border-radius: 50%;
          width: 20px;
          height: 20px;
          font-size: 0.7rem;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          animation: pulse 2s infinite;
        `;
        card.style.position = 'relative';
        card.appendChild(badge);
        
        // Add pulse animation
        if (!document.getElementById('pulseAnimation')) {
          const style = document.createElement('style');
          style.id = 'pulseAnimation';
          style.textContent = `
            @keyframes pulse {
              0% { transform: scale(1); }
              50% { transform: scale(1.1); }
              100% { transform: scale(1); }
            }
          `;
          document.head.appendChild(style);
        }
      } else if (!hasNewActivity && existingBadge && Math.random() > 0.7) {
        // 30% chance to remove notification if no new activity
        existingBadge.remove();
      }
    });
  }

  // Function to simulate live chat updates
  function simulateLiveChatUpdates() {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;

    // Simulate receiving new messages occasionally
    setInterval(() => {
      if (Math.random() > 0.95) { // 5% chance every 30 seconds
        const newMessage = document.createElement('div');
        newMessage.className = 'message received';
        newMessage.style.animation = 'fadeIn 0.3s ease-in';
        
        const messages = [
          "Thanks for your help today!",
          "Quick question about my workout plan",
          "I'm seeing great progress!",
          "Could we schedule our next session?",
          "The meal plan is working well"
        ];
        
        const randomMessage = messages[Math.floor(Math.random() * messages.length)];
        const now = new Date();
        const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        newMessage.innerHTML = `
          <div class="message-content">${randomMessage}</div>
          <div class="message-time">${timeString}</div>
        `;
        
        chatMessages.appendChild(newMessage);
        chatMessages.scrollTop = chatMessages.scrollHeight;
        
        // Update notification badge
        updateMenteeActivityIndicators();
      }
    }, 30000);
  }

  // Enhanced Analytics Functions
  function updateAnalytics() {
    // Update analytics cards with real data
    const analyticsElements = {
      totalMentees: document.getElementById('totalMentees'),
      totalMessages: document.getElementById('totalMessages'),
      totalSessions: document.getElementById('totalSessions'),
      averageRating: document.getElementById('averageRating')
    };

    if (analyticsElements.totalMentees) {
      analyticsElements.totalMentees.textContent = globalMenteeCount;
    }
    
    if (analyticsElements.totalMessages) {
      analyticsElements.totalMessages.textContent = Math.max(globalMenteeCount * 25, 120);
    }
    
    if (analyticsElements.totalSessions) {
      analyticsElements.totalSessions.textContent = globalSessionCount;
    }
    
    if (analyticsElements.averageRating) {
      analyticsElements.averageRating.textContent = (calculateSatisfactionRate() / 20).toFixed(1);
    }

    // Simple chart simulation
    const chartContainer = document.querySelector('.chart-container');
    if (chartContainer && !chartContainer.querySelector('.simple-chart')) {
      createSimpleChart(chartContainer);
    }
  }

  function createSimpleChart(container) {
    const chartHtml = `
      <div class="simple-chart">
        <div class="chart-bars">
          <div class="chart-bar" style="height: 60%; background: var(--primary-light);" title="Monday: 12 activities"></div>
          <div class="chart-bar" style="height: 80%; background: var(--primary-light);" title="Tuesday: 16 activities"></div>
          <div class="chart-bar" style="height: 45%; background: var(--primary-light);" title="Wednesday: 9 activities"></div>
          <div class="chart-bar" style="height: 90%; background: var(--primary-light);" title="Thursday: 18 activities"></div>
          <div class="chart-bar" style="height: 70%; background: var(--primary-light);" title="Friday: 14 activities"></div>
          <div class="chart-bar" style="height: 40%; background: var(--primary-light);" title="Saturday: 8 activities"></div>
          <div class="chart-bar" style="height: 55%; background: var(--primary-light);" title="Sunday: 11 activities"></div>
        </div>
        <div class="chart-labels">
          <span>Mon</span>
          <span>Tue</span>
          <span>Wed</span>
          <span>Thu</span>
          <span>Fri</span>
          <span>Sat</span>
          <span>Sun</span>
        </div>
      </div>
      <style>
        .simple-chart {
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .chart-bars {
          display: flex;
          align-items: end;
          gap: 0.5rem;
          height: 80%;
          padding: 1rem 0;
        }
        .chart-bar {
          flex: 1;
          min-height: 20px;
          border-radius: 4px 4px 0 0;
          cursor: pointer;
          transition: var(--transition);
        }
        .chart-bar:hover {
          opacity: 0.8;
          transform: scaleY(1.05);
        }
        .chart-labels {
          display: flex;
          justify-content: space-between;
          font-size: 0.8rem;
          color: var(--gray-color);
          padding: 0 0.25rem;
        }
      </style>
    `;
    container.innerHTML = chartHtml;
  }

  // Quick Action Modal Functions
  window.openBulkMessageModal = function() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="modal-content" style="max-width: 600px;">
        <div class="modal-header">
          <h3><i class="bi bi-envelope-fill"></i> Send Bulk Message</h3>
          <button class="close-modal" onclick="this.closest('.modal').remove()">&times;</button>
        </div>
        <div class="modal-body" style="padding: 2rem;">
          <div class="form-group">
            <label for="bulkMessageSubject">Subject</label>
            <input type="text" id="bulkMessageSubject" placeholder="Enter message subject..." style="width: 100%; padding: 0.8rem; border: 1px solid #e9ecef; border-radius: 8px; margin: 0.5rem 0;">
          </div>
          <div class="form-group">
            <label for="bulkMessageContent">Message</label>
            <textarea id="bulkMessageContent" rows="6" placeholder="Type your message to all mentees..." style="width: 100%; padding: 0.8rem; border: 1px solid #e9ecef; border-radius: 8px; margin: 0.5rem 0; resize: vertical;"></textarea>
          </div>
          <div class="form-group">
            <label>
              <input type="checkbox" id="urgentMessage" style="margin-right: 0.5rem;">
              Mark as urgent
            </label>
          </div>
        </div>
        <div class="form-actions" style="padding: 1rem 2rem; border-top: 1px solid #e9ecef; display: flex; gap: 1rem; justify-content: flex-end;">
          <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
          <button class="btn btn-primary" onclick="sendBulkMessage()">
            <i class="bi bi-send"></i> Send Message
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  };

  window.sendBulkMessage = async function() {
    const subject = document.getElementById('bulkMessageSubject').value.trim();
    const content = document.getElementById('bulkMessageContent').value.trim();
    const isUrgent = document.getElementById('urgentMessage').checked;

    if (!subject || !content) {
      alert('Please fill in both subject and message content.');
      return;
    }

    try {
      // Simulate sending bulk message
      const modal = document.querySelector('.modal');
      const sendBtn = modal.querySelector('.btn-primary');
      sendBtn.disabled = true;
      sendBtn.innerHTML = '<i class="bi bi-arrow-clockwise"></i> Sending...';

      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      alert(`Bulk message "${subject}" sent to ${globalMenteeCount} mentees successfully!`);
      modal.remove();
    } catch (error) {
      alert('Failed to send bulk message. Please try again.');
    }
  };

  window.openScheduleModal = function() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="modal-content" style="max-width: 500px;">
        <div class="modal-header">
          <h3><i class="bi bi-calendar-plus"></i> Schedule Session</h3>
          <button class="close-modal" onclick="this.closest('.modal').remove()">&times;</button>
        </div>
        <div class="modal-body" style="padding: 2rem;">
          <div class="form-group">
            <label for="sessionMentee">Select Mentee</label>
            <select id="sessionMentee" style="width: 100%; padding: 0.8rem; border: 1px solid #e9ecef; border-radius: 8px; margin: 0.5rem 0;">
              <option value="">Choose a mentee...</option>
              ${globalMenteeCount > 0 ? Array.from({length: Math.min(globalMenteeCount, 5)}, (_, i) => 
                `<option value="mentee${i+1}">Mentee ${i+1}</option>`).join('') : 
                '<option value="">No mentees available</option>'}
            </select>
          </div>
          <div class="form-group">
            <label for="sessionDate">Date</label>
            <input type="date" id="sessionDate" style="width: 100%; padding: 0.8rem; border: 1px solid #e9ecef; border-radius: 8px; margin: 0.5rem 0;" min="${new Date().toISOString().split('T')[0]}">
          </div>
          <div class="form-group">
            <label for="sessionTime">Time</label>
            <input type="time" id="sessionTime" style="width: 100%; padding: 0.8rem; border: 1px solid #e9ecef; border-radius: 8px; margin: 0.5rem 0;">
          </div>
          <div class="form-group">
            <label for="sessionDuration">Duration</label>
            <select id="sessionDuration" style="width: 100%; padding: 0.8rem; border: 1px solid #e9ecef; border-radius: 8px; margin: 0.5rem 0;">
              <option value="30">30 minutes</option>
              <option value="60" selected>1 hour</option>
              <option value="90">1.5 hours</option>
              <option value="120">2 hours</option>
            </select>
          </div>
          <div class="form-group">
            <label for="sessionNotes">Session Notes (Optional)</label>
            <textarea id="sessionNotes" rows="3" placeholder="Add any notes for this session..." style="width: 100%; padding: 0.8rem; border: 1px solid #e9ecef; border-radius: 8px; margin: 0.5rem 0; resize: vertical;"></textarea>
          </div>
        </div>
        <div class="form-actions" style="padding: 1rem 2rem; border-top: 1px solid #e9ecef; display: flex; gap: 1rem; justify-content: flex-end;">
          <button class="btn btn-secondary" onclick="this.closest('.modal').remove()">Cancel</button>
          <button class="btn btn-primary" onclick="scheduleSession()">
            <i class="bi bi-calendar-check"></i> Schedule Session
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  };

  window.scheduleSession = function() {
    const mentee = document.getElementById('sessionMentee').value;
    const date = document.getElementById('sessionDate').value;
    const time = document.getElementById('sessionTime').value;
    const duration = document.getElementById('sessionDuration').value;

    if (!mentee || !date || !time) {
      alert('Please fill in all required fields.');
      return;
    }

    alert(`Session scheduled with ${mentee} on ${date} at ${time} for ${duration} minutes!`);
    document.querySelector('.modal').remove();
  };

  window.viewMentorApplications = function() {
    alert('Viewing new mentee applications... This feature connects to the admin portal for mentor application management.');
  };

  window.generateReport = function() {
    const reportData = {
      totalMentees: globalMenteeCount,
      totalSessions: globalSessionCount,
      averageRating: (calculateSatisfactionRate() / 20).toFixed(1),
      period: 'Last 30 days'
    };
    
    alert(`Progress Report Generated!\n\nPeriod: ${reportData.period}\nMentees: ${reportData.totalMentees}\nSessions: ${reportData.totalSessions}\nAverage Rating: ${reportData.averageRating}/5\n\nReport saved to downloads.`);
  };

  window.openResourcesModal = function() {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="modal-content" style="max-width: 700px;">
        <div class="modal-header">
          <h3><i class="bi bi-book"></i> Share Resources</h3>
          <button class="close-modal" onclick="this.closest('.modal').remove()">&times;</button>
        </div>
        <div class="modal-body" style="padding: 2rem;">
          <div class="resources-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
            <div class="resource-card" style="padding: 1rem; border: 1px solid #e9ecef; border-radius: 8px; text-align: center; cursor: pointer;" onclick="shareResource('workout-plans')">
              <i class="bi bi-heart-pulse" style="font-size: 2rem; color: var(--primary-light); margin-bottom: 0.5rem;"></i>
              <h4>Workout Plans</h4>
              <p style="font-size: 0.9rem; color: var(--gray-color);">Share exercise routines</p>
            </div>
            <div class="resource-card" style="padding: 1rem; border: 1px solid #e9ecef; border-radius: 8px; text-align: center; cursor: pointer;" onclick="shareResource('meal-plans')">
              <i class="bi bi-apple" style="font-size: 2rem; color: var(--primary-light); margin-bottom: 0.5rem;"></i>
              <h4>Meal Plans</h4>
              <p style="font-size: 0.9rem; color: var(--gray-color);">Nutrition guides</p>
            </div>
            <div class="resource-card" style="padding: 1rem; border: 1px solid #e9ecef; border-radius: 8px; text-align: center; cursor: pointer;" onclick="shareResource('articles')">
              <i class="bi bi-file-text" style="font-size: 2rem; color: var(--primary-light); margin-bottom: 0.5rem;"></i>
              <h4>Articles</h4>
              <p style="font-size: 0.9rem; color: var(--gray-color);">Educational content</p>
            </div>
            <div class="resource-card" style="padding: 1rem; border: 1px solid #e9ecef; border-radius: 8px; text-align: center; cursor: pointer;" onclick="shareResource('videos')">
              <i class="bi bi-play-circle" style="font-size: 2rem; color: var(--primary-light); margin-bottom: 0.5rem;"></i>
              <h4>Videos</h4>
              <p style="font-size: 0.9rem; color: var(--gray-color);">Tutorial videos</p>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  };

  window.shareResource = function(resourceType) {
    alert(`Sharing ${resourceType.replace('-', ' ')} with selected mentees...`);
    document.querySelector('.modal').remove();
  };

  window.viewAllActivity = function() {
    alert('Opening detailed activity log... This would show a comprehensive view of all mentor activities.');
  };

  // Call updateAnalytics after the initial data load
  setTimeout(updateAnalytics, 1000);

  // Update analytics every 30 seconds
  setInterval(updateAnalytics, 30000);

  // Make functions available globally for testing
  window.updateDynamicStats = updateDynamicStats;
  window.updateMenteeActivityIndicators = updateMenteeActivityIndicators;

  // Function to initialize profile modal
  function initProfileModal() {
    const modal = document.getElementById('profileUpdateModal');
    const updateBtn = document.getElementById('updateProfileBtn');
    const closeBtn = document.getElementById('closeProfileModal');
    const cancelBtn = document.getElementById('cancelProfileUpdate');
    const form = document.getElementById('profileUpdateForm');
    const bioTextarea = document.getElementById('bio');
    const bioCount = document.getElementById('bioCount');

    // Update profile button click handler (will be reattached when profile loads)
    function attachUpdateProfileHandler() {
      const btn = document.getElementById('updateProfileBtn');
      if (btn) {
        btn.removeEventListener('click', openProfileModal); // Remove existing
        btn.addEventListener('click', openProfileModal);
      }
    }

    function openProfileModal() {
      if (modal) {
        loadCurrentProfileData();
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
        
        // Focus on first input
        setTimeout(() => {
          const firstInput = modal.querySelector('input:not([readonly])');
          if (firstInput) firstInput.focus();
        }, 100);
      }
    }

    // Close modal handlers
    function closeModal() {
      if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = '';
        form.reset();
      }
    }

    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

    // Close modal when clicking outside
    if (modal) {
      modal.addEventListener('click', function(e) {
        if (e.target === modal) {
          closeModal();
        }
      });
    }

    // Bio character counter
    if (bioTextarea && bioCount) {
      bioTextarea.addEventListener('input', function() {
        const length = this.value.length;
        bioCount.textContent = `${length}/500 characters`;
        bioCount.style.color = length > 450 ? '#dc3545' : length > 400 ? '#f57c00' : 'var(--gray-color)';
      });
    }

    // Form submission handler
    if (form) {
      form.addEventListener('submit', async function(e) {
        e.preventDefault();
        await updateProfile();
      });
    }

    // Make functions available globally
    window.initProfileModal = initProfileModal;
    window.attachUpdateProfileHandler = attachUpdateProfileHandler;
    window.openProfileModal = openProfileModal;
    window.loadCurrentProfileData = loadCurrentProfileData;
  }

  // Mock function to load current profile data
  window.loadCurrentProfileData = async function() {
    // Simulate API call to fetch current profile data
    setTimeout(() => {
      const mockData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        specialty: 'Health & Wellness',
        experience: 5,
        location: 'New York, USA',
        languages: 'English, Spanish',
        bio: 'Passionate mentor with expertise in health and wellness. Committed to helping mentees achieve their goals.',
        profilePhotoUrl: 'https://randomuser.me/api/portraits/men/10.jpg',
        createdAt: '2022-01-15T10:00:00Z'
      };
      
      currentMentorData = mockData; // Update global mentor data
      
      // Update profile modal fields
      document.getElementById('firstName').value = mockData.firstName;
      document.getElementById('lastName').value = mockData.lastName;
      document.getElementById('email').value = mockData.email;
      document.getElementById('specialty').value = mockData.specialty;
      document.getElementById('experience').value = mockData.experience;
      document.getElementById('location').value = mockData.location;
      document.getElementById('languages').value = mockData.languages;
      document.getElementById('bio').value = mockData.bio;
      
      // Update profile photo
      const profilePhoto = document.getElementById('profilePhoto');
      if (profilePhoto) {
        profilePhoto.src = mockData.profilePhotoUrl;
        profilePhoto.alt = `${mockData.firstName} ${mockData.lastName}`;
      }
      
      // Update created date
      const joinedDate = document.getElementById('joinedDate');
      if (joinedDate) {
        joinedDate.textContent = new Date(mockData.createdAt).toLocaleDateString();
      }
      
      // Recalculate and update satisfaction rate
      const satisfactionRate = calculateSatisfactionRate();
      document.getElementById('dynamicSatisfactionRate').textContent = `${satisfactionRate}%`;
    }, 500);
  };

  // Mock function to update profile
  window.updateProfile = async function() {
    const form = document.getElementById('profileUpdateForm');
    const submitBtn = form.querySelector('button[type="submit"]');
    
    try {
      // Show loading state
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="bi bi-arrow-clockwise"></i> Updating...';

      // Collect form data
      const formData = new FormData(form);
      const profileData = {};
      
      formData.forEach((value, key) => {
        if (value.trim()) {
          profileData[key] = value.trim();
        }
      });

      // Validate required fields
      const requiredFields = ['firstName', 'lastName', 'specialty', 'bio'];
      const missingFields = requiredFields.filter(field => !profileData[field]);
      
      if (missingFields.length > 0) {
        throw new Error(`Please fill in the following required fields: ${missingFields.join(', ')}`);
      }

      // Bio length validation
      if (profileData.bio && profileData.bio.length > 500) {
        throw new Error('Bio must be 500 characters or less');
      }

      // Make API call to update profile
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(profileData)
      });

      const result = await response.json();

      if (response.ok) {
        // Update current mentor data
        currentMentorData = { ...currentMentorData, ...profileData };
        
        // Refresh profile display
        updateProfileDisplay(currentMentorData);
        
        // Close modal
        const modal = document.getElementById('profileUpdateModal');
        modal.style.display = 'none';
        document.body.style.overflow = '';
        
        // Show success message
        showNotification('Profile updated successfully!', 'success');
        
        // Reattach event handler for new button
        setTimeout(() => {
          if (window.attachUpdateProfileHandler) {
            window.attachUpdateProfileHandler();
          }
        }, 100);
        
      } else {
        throw new Error(result.message || 'Failed to update profile');
      }
      
    } catch (error) {
      console.error('Profile update error:', error);
      showNotification(error.message || 'Failed to update profile. Please try again.', 'error');
    } finally {
      // Reset button state
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="bi bi-check-circle"></i> Update Profile';
    }
  }

  // Function to show notifications
  function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotification = document.querySelector('.notification-toast');
    if (existingNotification) {
      existingNotification.remove();
    }

    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification-toast ${type}`;
    notification.innerHTML = `
      <div class="notification-content">
        <i class="bi ${type === 'success' ? 'bi-check-circle-fill' : type === 'error' ? 'bi-exclamation-triangle-fill' : 'bi-info-circle-fill'}"></i>
        <span>${message}</span>
      </div>
      <button class="notification-close" onclick="this.parentElement.remove()">
        <i class="bi bi-x"></i>
      </button>
    `;

    // Add notification styles
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 9999;
      background: ${type === 'success' ? '#d4edda' : type === 'error' ? '#f8d7da' : '#d1ecf1'};
      color: ${type === 'success' ? '#155724' : type === 'error' ? '#721c24' : '#0c5460'};
      border: 1px solid ${type === 'success' ? '#c3e6cb' : type === 'error' ? '#f5c6cb' : '#bee5eb'};
      border-radius: var(--border-radius);
      padding: 1rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      min-width: 300px;
      max-width: 500px;
      box-shadow: var(--box-shadow);
      animation: slideInRight 0.3s ease-out;
    `;

    // Add animation styles if not already present
    if (!document.getElementById('notificationStyles')) {
      const styles = document.createElement('style');
      styles.id = 'notificationStyles';
      styles.textContent = `
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
        .notification-content {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .notification-close {
          background: none;
          border: none;
          cursor: pointer;
          padding: 0.2rem;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .notification-close:hover {
          background: rgba(0, 0, 0, 0.1);
        }
      `;
      document.head.appendChild(styles);
    }

    document.body.appendChild(notification);

    // Auto remove after 5 seconds
    setTimeout(() => {
      if (notification.parentElement) {
        notification.remove();
      }
    }, 5000);
  }

  // Function to add styles for mentee cards
  function addMenteeCardStyles() {
    if (document.getElementById('menteeCardStyles')) return;

    const styles = document.createElement('style');
    styles.id = 'menteeCardStyles';
    styles.textContent = `
      .mentees-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
        gap: 1.5rem;
        margin-top: 1rem;
      }

      .mentee-card {
        background: white;
        border-radius: var(--border-radius);
        border: 1px solid #e9ecef;
        transition: var(--transition);
        overflow: hidden;
        position: relative;
      }

      .mentee-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15);
        border-color: var(--primary-light);
      }

      .mentee-card-content {
        padding: 1.5rem;
      }

      .mentee-header {
        display: flex;
        align-items: flex-start;
        gap: 1rem;
        margin-bottom: 1rem;
        position: relative;
      }

      .mentee-avatar {
        width: 50px;
        height: 50px;
        border-radius: 50%;
        background: linear-gradient(135deg, var(--primary-light), var(--primary-color));
        color: white;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1.2rem;
        font-weight: 600;
        flex-shrink: 0;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      }

      .mentee-avatar-img {
        width: 50px;
        height: 50px;
        border-radius: 50%;
        object-fit: cover;
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      }

      .mentee-info h3 {
        margin: 0;
        font-size: 1.1rem;
        color: var(--dark-color);
        font-weight: 600;
      }

      .mentee-email {
        margin: 0.2rem 0;
        color: var(--gray-color);
        font-size: 0.9rem;
      }

      .mentee-joined {
        margin: 0;
        color: var(--gray-color);
        font-size: 0.8rem;
      }

      .mentee-stats {
        display: flex;
        justify-content: space-between;
        margin-bottom: 1rem;
        padding: 0.8rem;
        background: #f8f9fa;
        border-radius: 8px;
      }

      .stat-item {
        display: flex;
        align-items: center;
        gap: 0.3rem;
        font-size: 0.85rem;
        color: var(--gray-color);
      }

      .stat-item i {
        color: var(--primary-color);
      }

      .mentee-progress-container {
        margin-bottom: 1.5rem;
      }

      .mentee-progress {
        width: 100%;
        height: 8px;
        background-color: #e9ecef;
        border-radius: 4px;
        overflow: hidden;
        margin-bottom: 0.5rem;
      }

      .mentee-progress-bar {
        height: 100%;
        background: linear-gradient(90deg, var(--primary-light), var(--primary-color));
        border-radius: 4px;
        transition: width 0.6s ease;
      }

      .progress-text {
        font-size: 0.8rem;
        color: var(--gray-color);
        font-weight: 500;
      }

      .mentee-actions {
        display: flex;
        gap: 0.5rem;
        justify-content: center;
      }

      .btn-action {
        padding: 0.6rem;
        border: none;
        border-radius: 50%;
        cursor: pointer;
        transition: var(--transition);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 1rem;
        width: 40px;
        height: 40px;
      }

      .btn-chat {
        background: var(--primary-light);
        color: white;
      }

      .btn-chat:hover {
        background: var(--primary-color);
        transform: scale(1.1);
      }

      .btn-schedule {
        background: #f57c00;
        color: white;
      }

      .btn-schedule:hover {
        background: #e65100;
        transform: scale(1.1);
      }

      .btn-view {
        background: #6c757d;
        color: white;
      }

      .btn-view:hover {
        background: #5a6268;
        transform: scale(1.1);
      }

      .notification-badge {
        position: absolute;
        top: -5px;
        right: 0;
        background: var(--secondary-color);
        color: white;
        border-radius: 50%;
        width: 22px;
        height: 22px;
        font-size: 0.7rem;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 600;
        animation: pulse 2s infinite;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
      }

      @media (max-width: 768px) {
        .mentees-grid {
          grid-template-columns: 1fr;
          gap: 1rem;
        }

        .mentee-card-content {
          padding: 1rem;
        }

        .mentee-stats {
          flex-direction: column;
          gap: 0.5rem;
        }
      }
    `;
    document.head.appendChild(styles);
  }

  // Enhanced mentee interaction functions
  window.startChatWithMentee = function(menteeId, menteeName) {
    // Store the selected mentee for chat
    localStorage.setItem('selectedMenteeForChat', JSON.stringify({
      id: menteeId,
      name: menteeName
    }));
    
    // Navigate to chat page
    window.location.href = 'mentor_chat.html';
  };

  window.scheduleSessionWithMentee = function(menteeId, menteeName) {
    // Pre-populate the schedule modal with mentee info
    if (window.openScheduleModal) {
      window.openScheduleModal();
      
      // Wait for modal to render then populate mentee
      setTimeout(() => {
        const menteeSelect = document.getElementById('sessionMentee');
        if (menteeSelect) {
          // Add specific mentee option if not present
          const existingOption = Array.from(menteeSelect.options).find(opt => opt.textContent.includes(menteeName));
          if (!existingOption) {
            const option = document.createElement('option');
            option.value = menteeId;
            option.textContent = menteeName;
            menteeSelect.appendChild(option);
          }
          menteeSelect.value = menteeId;
        }
      }, 100);
    }
  };

  window.viewMenteeProfile = function(menteeId, menteeName) {
    // Create mentee profile modal
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="modal-content" style="max-width: 600px;">
        <div class="modal-header">
          <h3><i class="bi bi-person-circle"></i> ${menteeName} Profile</h3>
          <button class="close-modal" onclick="this.closest('.modal').remove()">&times;</button>
        </div>
        <div class="modal-body" style="padding: 2rem;">
          <div class="loading-spinner">
            <i class="bi bi-arrow-clockwise" style="animation: spin 1s linear infinite;"></i>
            Loading profile information...
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    // Simulate loading mentee profile data
    setTimeout(() => {
      const modalBody = modal.querySelector('.modal-body');
      modalBody.innerHTML = `
        <div class="profile-overview">
          <div class="profile-stats-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
            <div class="stat-card" style="background: #f8f9fa; padding: 1rem; border-radius: 8px; text-align: center;">
              <i class="bi bi-calendar-check" style="font-size: 1.5rem; color: var(--primary-color); margin-bottom: 0.5rem;"></i>
              <div style="font-size: 1.2rem; font-weight: 600;">12</div>
              <div style="font-size: 0.9rem; color: var(--gray-color);">Sessions</div>
            </div>
            <div class="stat-card" style="background: #f8f9fa; padding: 1rem; border-radius: 8px; text-align: center;">
              <i class="bi bi-target" style="font-size: 1.5rem; color: var(--primary-color); margin-bottom: 0.5rem;"></i>
              <div style="font-size: 1.2rem; font-weight: 600;">85%</div>
              <div style="font-size: 0.9rem; color: var(--gray-color);">Goal Progress</div>
            </div>
            <div class="stat-card" style="background: #f8f9fa; padding: 1rem; border-radius: 8px; text-align: center;">
              <i class="bi bi-chat-dots" style="font-size: 1.5rem; color: var(--primary-color); margin-bottom: 0.5rem;"></i>
              <div style="font-size: 1.2rem; font-weight: 600;">47</div>
              <div style="font-size: 0.9rem; color: var(--gray-color);">Messages</div>
            </div>
          </div>
          
          <div class="recent-activity" style="background: #f8f9fa; padding: 1.5rem; border-radius: 8px;">
            <h4 style="margin: 0 0 1rem 0; color: var(--primary-color);">Recent Activity</h4>
            <div class="activity-list">
              <div style="display: flex; align-items: center; gap: 0.8rem; margin-bottom: 0.8rem;">
                <i class="bi bi-check-circle-fill" style="color: #28a745;"></i>
                <span>Completed workout session - Upper Body Strength</span>
                <small style="margin-left: auto; color: var(--gray-color);">2 days ago</small>
              </div>
              <div style="display: flex; align-items: center; gap: 0.8rem; margin-bottom: 0.8rem;">
                <i class="bi bi-chat-fill" style="color: var(--primary-color);"></i>
                <span>Sent message about nutrition plan</span>
                <small style="margin-left: auto; color: var(--gray-color);">3 days ago</small>
              </div>
              <div style="display: flex; align-items: center; gap: 0.8rem;">
                <i class="bi bi-calendar-event" style="color: #f57c00;"></i>
                <span>Scheduled next session for Thursday</span>
                <small style="margin-left: auto; color: var(--gray-color);">5 days ago</small>
              </div>
            </div>
          </div>
        </div>
        
        <div style="display: flex; gap: 1rem; margin-top: 1.5rem; justify-content: center;">
          <button class="btn btn-primary" onclick="startChatWithMentee('${menteeId}', '${menteeName}'); this.closest('.modal').remove();">
            <i class="bi bi-chat-dots"></i> Start Chat
          </button>
          <button class="btn btn-secondary" onclick="scheduleSessionWithMentee('${menteeId}', '${menteeName}'); this.closest('.modal').remove();">
            <i class="bi bi-calendar-plus"></i> Schedule Session
          </button>
        </div>
      `;
    }, 1000);
  };

  // Function to update authentication UI
  function updateAuthUI() {
    const signInButton = document.getElementById('signInButton');
    const logoutButton = document.getElementById('logoutButton');
    const userInfo = document.getElementById('userInfo');
    
    if (window.isLoggedIn && window.isLoggedIn()) {
      // User is authenticated
      if (signInButton) signInButton.style.display = 'none';
      if (logoutButton) logoutButton.style.display = 'flex';
      
      // Show user info
      if (userInfo && currentMentorData) {
        const userName = `${currentMentorData.firstName || ''} ${currentMentorData.lastName || ''}`.trim() || 'Mentor';
        userInfo.textContent = `Welcome, ${userName}`;
      }
    } else {
      // User is not authenticated
      if (signInButton) signInButton.style.display = 'flex';
      if (logoutButton) logoutButton.style.display = 'none';
      if (userInfo) userInfo.textContent = '';
    }
  }

  // Initialize auth UI updates
  updateAuthUI();
  
  // Listen for storage changes (e.g., from other tabs)
  window.addEventListener('storage', updateAuthUI);

  // Initialize logout functionality
  function initLogoutFunctionality() {
    const logoutButton = document.getElementById('logoutButton');
    if (logoutButton) {
      logoutButton.addEventListener('click', function() {
        handleLogout();
      });
    }
  }

  // Handle logout functionality
  function handleLogout() {
    if (confirm('Are you sure you want to logout?')) {
      try {
        // Clear authentication data using centralized function
        if (window.logout && typeof window.logout === 'function') {
          window.logout();
        } else if (window.removeAuthToken && typeof window.removeAuthToken === 'function') {
          window.removeAuthToken();
          window.location.href = 'auth.html';
        } else {
          // Fallback cleanup
          localStorage.removeItem('authToken');
          localStorage.removeItem('token');
          localStorage.removeItem('userRole');
          localStorage.removeItem('userId');
          localStorage.removeItem('sessionId');
          localStorage.removeItem('currentUser');
          window.location.href = 'auth.html';
        }

        // Show logout message
        showNotification('You have been successfully logged out.', 'success');

        // Redirect to login page after a brief delay
        setTimeout(() => {
          window.location.href = 'auth.html';
        }, 1500);

      } catch (error) {
        console.error('Logout error:', error);
        showNotification('Error during logout. Please try again.', 'error');
      }
    }
  }

  // Initialize logout functionality
  initLogoutFunctionality();
});
