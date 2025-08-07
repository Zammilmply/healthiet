const geoip = require('geoip-lite');
const UsageLog = require('../models/UsageLog');

// Guard middleware for admin analytics endpoints
function requireAdminRole(req, res, next) {
  if (!req.user || !req.user.role) {
    return res.status(401).json({ success: false, message: 'Unauthorized: user or role missing' });
  }
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ success: false, message: 'Forbidden: Admins only' });
  }
  next();
}

// Admin: Get all usage logs (optionally filter by user, event type, page URL, date range)
exports.getUsageLogs = async (req, res) => {
  try {
    const { userId, eventType, pageUrl, fromDate, toDate } = req.query;
    let query = {};
    if (userId) query.userId = userId;
    if (eventType) query.eventType = eventType;
    if (pageUrl) query.pageUrl = { $regex: pageUrl, $options: 'i' };
    if (fromDate || toDate) {
      query.timestamp = {};
      if (fromDate) query.timestamp.$gte = new Date(fromDate);
      if (toDate) query.timestamp.$lte = new Date(toDate);
    }
    const logs = await UsageLog.find(query)
      .sort({ timestamp: -1 })
      .populate('userId', 'email firstName lastName role');
    res.status(200).json({ success: true, count: logs.length, data: logs });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch logs' });
  }
};

// Public: Log a usage event (guests and authenticated users)
exports.logUsageEvent = async (req, res) => {
  try {
    const { sessionId, userId, userRole, eventType, pageUrl, details, timestamp } = req.body;
    if (!sessionId || !eventType || !pageUrl) {
      return res.status(400).json({ success: false, message: 'Missing required fields.' });
    }

    // Extract IP and user agent from request
    const ipAddress = req._client_ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    const userAgent = req._user_agent || req.headers['user-agent'] || '';

    const log = await UsageLog.create({
      sessionId,
      userId: userId || undefined,
      userRole: userRole || 'Guest',
      eventType,
      pageUrl,
      details,
      timestamp: timestamp ? new Date(timestamp) : new Date(),
      ipAddress,
      userAgent
    });
    
    res.status(201).json({ success: true, data: log });
  } catch (err) {
    console.error('Error logging usage event:', err);
    res.status(500).json({ success: false, message: 'Failed to log usage event.' });
  }
};

// Enhanced logging for specific activities
exports.logActivity = async (req, res) => {
  try {
    const { activityType, details, pageUrl } = req.body;
    const userId = req.user ? req.user._id : null;
    const userRole = req.user ? req.user.role : 'Guest';
    const sessionId = req.body.sessionId || req.sessionID || 'anonymous';

    // Create usage log entry
    const logData = {
      sessionId,
      userId,
      userRole,
      eventType: activityType,
      pageUrl: pageUrl || req.headers.referer || '',
      details: details || {},
      timestamp: new Date()
    };

    const log = await UsageLog.create(logData);
    res.status(201).json({ success: true, logId: log._id });
  } catch (err) {
    console.error('Error logging activity:', err);
    res.status(500).json({ success: false, message: 'Failed to log activity' });
  }
};

// Admin: Get user analytics (total, active, new in last 30d)
exports.getUserAnalytics = async (req, res) => {
  try {
    const User = require('../models/User');
    const total = await User.countDocuments({});
    const active = await User.countDocuments({ status: 'active' });
    const new30d = await User.countDocuments({ createdAt: { $gte: new Date(Date.now() - 30*24*60*60*1000) } });
    res.json({ total, active, new30d });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch user analytics' });
  }
};

// Admin: Get mentor analytics (total, pending, active)
exports.getMentorAnalytics = async (req, res) => {
  try {
    const User = require('../models/User');
    const total = await User.countDocuments({ role: 'Mentor' });
    const pending = await User.countDocuments({ role: 'Mentor', status: 'pending' });
    const active = await User.countDocuments({ role: 'Mentor', status: 'active' });
    res.json({ total, pending, active });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch mentor analytics' });
  }
};

// Admin: Get recipe analytics (total, most popular)
exports.getRecipeAnalytics = async (req, res) => {
  try {
    const Recipe = require('../models/Recipe');
    const total = await Recipe.countDocuments({});
    // Most popular by usage logs
    const UsageLog = require('../models/UsageLog');
    const mostPopularLog = await UsageLog.aggregate([
      { $match: { eventType: 'RECIPE_VIEW' } },
      { $group: { _id: '$details.recipeId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 1 }
    ]);
    let mostPopular = null;
    if (mostPopularLog.length && mostPopularLog[0]._id) {
      mostPopular = await Recipe.findById(mostPopularLog[0]._id).lean();
    }
    res.json({ total, mostPopular });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch recipe analytics' });
  }
};

// Admin: Get calculator analytics (BMI, Calorie usage counts)
exports.getCalculatorAnalytics = async (req, res) => {
  try {
    const CalculatorLog = require('../models/CalculatorLog');
    const bmi = await CalculatorLog.countDocuments({ calculationType: 'BMI' });
    const calorie = await CalculatorLog.countDocuments({ calculationType: 'Calorie' });
    res.json({ bmi, calorie });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch calculator analytics' });
  }
};

// Admin: Get recent usage logs (last 50)
exports.getRecentUsageLogs = async (req, res) => {
  try {
    const logs = await UsageLog.find({})
      .sort({ timestamp: -1 })
      .limit(50)
      .populate('userId', 'email firstName lastName role');
    res.json({ logs });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch recent logs' });
  }
};

// Admin: Get user growth chart data
exports.getUserGrowthChart = async (req, res) => {
    try {
        const User = require('../models/User');
        const { period = 'month' } = req.query; // Default to month
        
        let dateFormat, matchFilter;
        const now = new Date();
        
        switch (period.toLowerCase()) {
            case 'week':
                // Last 7 days, group by day
                dateFormat = '%Y-%m-%d';
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                matchFilter = { createdAt: { $gte: weekAgo } };
                break;
            case 'year':
                // Last 5 years, group by year
                dateFormat = '%Y';
                const fiveYearsAgo = new Date(now.getFullYear() - 5, 0, 1);
                matchFilter = { createdAt: { $gte: fiveYearsAgo } };
                break;
            case 'month':
            default:
                // Last 12 months, group by month
                dateFormat = '%Y-%m';
                const yearAgo = new Date(now.getFullYear(), now.getMonth() - 12, 1);
                matchFilter = { createdAt: { $gte: yearAgo } };
                break;
        }

        const pipeline = [
            { $match: matchFilter },
            {
                $group: {
                    _id: { $dateToString: { format: dateFormat, date: '$createdAt' } },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ];

        const userGrowthData = await User.aggregate(pipeline);

        // Fill in missing periods with 0 counts
        const filledData = fillMissingPeriods(userGrowthData, period);

        console.log('[DEBUG] User Growth Data for period', period, ':', filledData);

        res.status(200).json({ success: true, data: filledData, period });
    } catch (err) {
        console.error('Error fetching user growth data:', err);
        res.status(500).json({ success: false, message: 'Failed to fetch user growth data.' });
    }
};

// Helper function to fill missing periods with 0 counts
function fillMissingPeriods(data, period) {
    if (!data.length) return [];
    
    const result = [];
    const now = new Date();
    
    switch (period.toLowerCase()) {
        case 'week':
            // Fill last 7 days
            for (let i = 6; i >= 0; i--) {
                const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
                const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
                const existing = data.find(d => d._id === dateStr);
                result.push({
                    _id: dateStr,
                    count: existing ? existing.count : 0,
                    label: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
                });
            }
            break;
        case 'year':
            // Fill years from earliest data to current year
            const years = data.map(d => parseInt(d._id)).sort();
            const startYear = years.length ? years[0] : now.getFullYear();
            const endYear = now.getFullYear();
            for (let year = startYear; year <= endYear; year++) {
                const existing = data.find(d => d._id === year.toString());
                result.push({
                    _id: year.toString(),
                    count: existing ? existing.count : 0,
                    label: year.toString()
                });
            }
            break;
        case 'month':
        default:
            // Fill last 12 months
            for (let i = 11; i >= 0; i--) {
                const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const monthStr = date.toISOString().substring(0, 7); // YYYY-MM
                const existing = data.find(d => d._id === monthStr);
                result.push({
                    _id: monthStr,
                    count: existing ? existing.count : 0,
                    label: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
                });
            }
            break;
    }
    
    return result;
}

// Admin: Get user distribution by role (for chart)
exports.getUserDistributionChart = async (req, res) => {
  try {
    const User = require('../models/User');
    const roles = ['Mentee', 'Mentor', 'Admin'];
    const labels = roles;
    const data = [];
    for (const role of roles) {
      const count = await User.countDocuments({ role });
      data.push(count);
    }
    // Debug output
    console.log('[DEBUG] User Distribution Chart:', { labels, data });
    res.json({ labels, data });
  } catch (err) {
    console.error('[DEBUG] Error in getUserDistributionChart:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch user distribution chart' });
  }
};
