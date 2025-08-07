// Enhanced Utility for logging usage events to the backend
function getOrCreateSessionId() {
  // Use centralized session ID if available
  if (window.getSessionId) {
    return window.getSessionId();
  }
  
  let sessionId = localStorage.getItem('sessionId');
  if (!sessionId) {
    sessionId = 'sess_' + Math.random().toString(36).substr(2, 10) + '_' + Date.now();
    localStorage.setItem('sessionId', sessionId);
  }
  return sessionId;
}

function getUserInfo() {
  let userId = null, userRole = null;
  
  // Priority 1: Use AuthManager instance if available
  if (window.authManager && typeof window.authManager.isAuthenticated === 'function' && window.authManager.isAuthenticated()) {
    userId = window.authManager.getUserId();
    userRole = window.authManager.getUserRole();
    console.log('AuthManager auth info:', { userId, userRole });
  }
  // Priority 2: Use centralized auth functions if available
  else if (window.getUserId && window.getUserRole && window.isLoggedIn && window.isLoggedIn()) {
    userId = window.getUserId();
    userRole = window.getUserRole();
    console.log('Global auth functions info:', { userId, userRole });
  } 
  // Priority 3: Try to parse token directly
  else if (window.getAuthToken && window.isLoggedIn && window.isLoggedIn()) {
    try {
      const token = window.getAuthToken();
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        userId = payload.id || payload.userId || null;
        userRole = payload.role || payload.userRole || null;
        console.log('Token parsed auth info:', { userId, userRole });
      }
    } catch (e) {
      console.error('Error parsing auth token:', e);
    }
  }
  
  // If still no auth info, check if user is logged in but functions not working
  if (!userId && !userRole) {
    if (window.isLoggedIn && window.isLoggedIn()) {
      console.warn('User appears logged in but no auth info available');
      userRole = 'Guest'; // Fallback to ensure proper logging
    } else {
      userRole = 'Guest';
    }
  }
  
  console.log('Final auth info used for logging:', { userId, userRole });
  return { userId, userRole };
}

// --- ENHANCED UNIVERSAL USAGE LOGGER ---
function logUsage(eventType, details = {}) {
  const sessionId = getOrCreateSessionId();
  const { userId, userRole } = getUserInfo();
  const payload = {
    sessionId,
    userId,
    userRole,
    eventType,
    pageUrl: window.location.pathname,
    details,
    timestamp: new Date().toISOString()
  };
  
  // Use centralized authFetch if available, fallback to regular fetch
  const fetchMethod = window.authFetch || fetch;
  const apiUrl = window.authFetch ? '/api/usage-logs' : 'http://localhost:5000/api/usage-logs';
  
  fetchMethod(apiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  }).catch(err => console.error('Failed to log usage:', err));
}

// Enhanced activity logging for specific events
function logActivity(activityType, details = {}) {
  const sessionId = getOrCreateSessionId();
  
  // Get user info, but prioritize details if they contain auth info
  let { userId, userRole } = getUserInfo();
  
  // If details contain auth info, use it (this comes from AuthManager.logActivity)
  if (details.userId !== undefined) {
    userId = details.userId;
  }
  if (details.userRole !== undefined) {
    userRole = details.userRole;
  }
  if (details.sessionId !== undefined) {
    // Use the session ID from details if provided
  }
  
  const payload = {
    sessionId,
    userId,
    userRole: userRole || 'Guest',
    activityType,
    pageUrl: window.location.pathname,
    details,
    timestamp: new Date().toISOString()
  };
  
  // Use centralized authFetch if available, fallback to regular fetch
  const fetchMethod = window.authFetch || fetch;
  const apiUrl = window.authFetch ? '/api/logs/activity' : 'http://localhost:5000/api/logs/activity';
  
  console.log('Logging activity:', { activityType, payload });
  
  fetchMethod(apiUrl, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  }).catch(err => console.error('Failed to log activity:', err));
}

// Page tracking with time spent
let pageStartTime = Date.now();
let lastActiveTime = Date.now();

// Track page view and time spent
if (typeof window !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function() {
    pageStartTime = Date.now();
    logUsage('PAGE_VIEW', {
      referrer: document.referrer,
      timestamp: new Date().toISOString()
    });
  });

  // Track page leave with time spent
  window.addEventListener('beforeunload', function() {
    const timeSpent = Date.now() - pageStartTime;
    logUsage('PAGE_LEAVE', {
      timeSpent: timeSpent,
      page: window.location.pathname
    });
  });

  // Track user activity to measure engagement
  ['click', 'scroll', 'keypress', 'mousemove'].forEach(event => {
    document.addEventListener(event, function() {
      lastActiveTime = Date.now();
    }, { passive: true });
  });
}

// Calculator usage logging
function logCalculatorUsage(calculatorType, inputs, results) {
  logUsage('CALCULATOR_USAGE', {
    calculatorType: calculatorType.toUpperCase(),
    inputs: inputs,
    results: results,
    timestamp: new Date().toISOString()
  });
}

// BMI Calculator specific logging
function logBMICalculation(height, weight, result) {
  logCalculatorUsage('BMI', { height, weight }, { bmi: result.bmi, category: result.category });
}

// Calorie Calculator specific logging
function logCalorieCalculation(inputs, result) {
  logCalculatorUsage('CALORIE', inputs, { calories: result.calories, bmr: result.bmr });
}

// Feature usage logging
function logFeatureUsage(featureName, actionDetails = {}) {
  logUsage('FEATURE_USAGE', {
    featureName,
    actionDetails,
    timestamp: new Date().toISOString()
  });
}

// Content interaction logging
function logContentInteraction(contentType, contentId, action, details = {}) {
  logUsage('CONTENT_INTERACTION', {
    contentType,
    contentId,
    actionDetails: { action, ...details },
    timestamp: new Date().toISOString()
  });
}

// Diet plan usage
function logDietPlanInteraction(action, planDetails = {}) {
  logFeatureUsage('diet-plan', { action, planDetails });
}

// Workout plan usage
function logWorkoutPlanInteraction(action, workoutDetails = {}) {
  logFeatureUsage('workout-plan', { action, workoutDetails });
}

// Recipe interaction
function logRecipeInteraction(recipeId, action, details = {}) {
  logContentInteraction('recipe', recipeId, action, details);
}

// Navigation tracking
function logNavigation(fromPage, toPage, navigationMethod = 'click') {
  logUsage('NAVIGATION', {
    fromPage,
    toPage,
    method: navigationMethod,
    timestamp: new Date().toISOString()
  });
}

// Form submission tracking
function logFormSubmission(formName, formData = {}, success = true) {
  logUsage('FORM_SUBMISSION', {
    formName,
    success,
    timestamp: new Date().toISOString()
  });
}

// Authentication events
function logAuthEvent(eventType, details = {}) {
  logUsage('AUTH_EVENT', {
    authEventType: eventType,
    ...details,
    timestamp: new Date().toISOString()
  });
}

// Search tracking
function logSearch(searchTerm, searchType, results = 0) {
  logUsage('SEARCH', {
    searchTerm,
    searchType,
    resultsCount: results,
    timestamp: new Date().toISOString()
  });
}

// Error tracking
function logError(errorType, errorMessage, context = {}) {
  logUsage('ERROR', {
    errorType,
    errorMessage,
    context,
    timestamp: new Date().toISOString()
  });
}

// Export functions globally
window.logUsage = logUsage;
window.logCalculatorUsage = logCalculatorUsage;
window.logBMICalculation = logBMICalculation;
window.logCalorieCalculation = logCalorieCalculation;
window.logFeatureUsage = logFeatureUsage;
window.logContentInteraction = logContentInteraction;
window.logDietPlanInteraction = logDietPlanInteraction;
window.logWorkoutPlanInteraction = logWorkoutPlanInteraction;
window.logRecipeInteraction = logRecipeInteraction;
window.logNavigation = logNavigation;
window.logFormSubmission = logFormSubmission;
window.logAuthEvent = logAuthEvent;
window.logSearch = logSearch;
window.logError = logError;

// Auto-patch existing functions for seamless integration
if (window.loginUser) {
  const origLoginUser = window.loginUser;
  window.loginUser = async function(...args) {
    try {
      const result = await origLoginUser.apply(this, args);
      if (result && result.token) {
        logAuthEvent('LOGIN_SUCCESS', { email: args[0]?.email });
      }
      return result;
    } catch (error) {
      logAuthEvent('LOGIN_FAILED', { email: args[0]?.email, error: error.message });
      throw error;
    }
  };
}

if (window.registerUser) {
  const origRegisterUser = window.registerUser;
  window.registerUser = async function(...args) {
    try {
      const result = await origRegisterUser.apply(this, args);
      if (result && result.token) {
        logAuthEvent('SIGNUP_SUCCESS', { email: args[0]?.email });
      }
      return result;
    } catch (error) {
      logAuthEvent('SIGNUP_FAILED', { email: args[0]?.email, error: error.message });
      throw error;
    }
  };
}

// Specific activity loggers
window.logBMICalculation = (bmi, height, weight) => {
  logActivity('BMI_CALCULATION', { bmi, height, weight });
};

window.logCalorieCalculation = (calories, age, gender, activity_level) => {
  logActivity('CALORIE_CALCULATION', { calories, age, gender, activity_level });
};

window.logPageView = (pageTitle) => {
  logActivity('PAGE_VIEW', { pageTitle, url: window.location.href });
};

window.logUserRegistration = (email, role) => {
  logActivity('USER_REGISTRATION', { email, role });
};

window.logUserLogin = (email, role) => {
  logActivity('USER_LOGIN', { email, role });
};

window.logMentorApplication = (specialty, bio) => {
  logActivity('MENTOR_APPLICATION', { specialty, bio });
};
