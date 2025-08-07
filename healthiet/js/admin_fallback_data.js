// js/admin_fallback_data.js
/**
 * Fallback data for admin dashboard when APIs are not available
 * This provides sample data to keep the dashboard functional during development
 */

window.AdminFallbackData = {
    // Sample statistics
    statistics: {
        users: 1247,
        mentors: 43,
        applications: 7,
        recipes: 89
    },

    // Sample user growth data
    userGrowth: {
        week: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            data: [12, 19, 15, 25, 30, 18, 22]
        },
        month: {
            labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
            data: [45, 78, 65, 95]
        },
        year: {
            labels: ['Q1', 'Q2', 'Q3', 'Q4'],
            data: [120, 180, 165, 220]
        }
    },

    // Sample user distribution
    userDistribution: {
        labels: ['Mentees', 'Mentors', 'Admins'],
        data: [85, 12, 3]
    },

    // Sample recent activities
    activities: [
        {
            eventType: 'REGISTER',
            timestamp: new Date(Date.now() - 1000 * 60 * 5), // 5 minutes ago
            userId: { firstName: 'Sarah', lastName: 'Johnson', email: 'sarah@example.com' },
            userRole: 'Mentee',
            sessionId: 'sess_' + Math.random().toString(36).substr(2, 9),
            pageUrl: '/register',
            ipAddress: '192.168.1.100'
        },
        {
            eventType: 'LOGIN',
            timestamp: new Date(Date.now() - 1000 * 60 * 15), // 15 minutes ago
            userId: { firstName: 'Mike', lastName: 'Davis', email: 'mike@example.com' },
            userRole: 'Mentor',
            sessionId: 'sess_' + Math.random().toString(36).substr(2, 9),
            pageUrl: '/login',
            ipAddress: '192.168.1.101'
        },
        {
            eventType: 'BMI_CALCULATION',
            timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
            userId: { firstName: 'Emily', lastName: 'Chen', email: 'emily@example.com' },
            userRole: 'Mentee',
            sessionId: 'sess_' + Math.random().toString(36).substr(2, 9),
            pageUrl: '/bmi',
            ipAddress: '192.168.1.102',
            details: { results: { bmi: 22.5, category: 'Normal' } }
        },
        {
            eventType: 'MENTOR_APPLICATION',
            timestamp: new Date(Date.now() - 1000 * 60 * 60), // 1 hour ago
            userId: { firstName: 'David', lastName: 'Wilson', email: 'david@example.com' },
            userRole: 'Guest',
            sessionId: 'sess_' + Math.random().toString(36).substr(2, 9),
            pageUrl: '/mentor-application',
            ipAddress: '192.168.1.103'
        },
        {
            eventType: 'CALORIE_CALCULATION',
            timestamp: new Date(Date.now() - 1000 * 60 * 90), // 1.5 hours ago
            userId: { firstName: 'Lisa', lastName: 'Martinez', email: 'lisa@example.com' },
            userRole: 'Mentee',
            sessionId: 'sess_' + Math.random().toString(36).substr(2, 9),
            pageUrl: '/calorie-calculator',
            ipAddress: '192.168.1.104',
            details: { results: { calories: 1850, goal: 'weight loss' } }
        },
        {
            eventType: 'PAGE_VIEW',
            timestamp: new Date(Date.now() - 1000 * 60 * 120), // 2 hours ago
            userId: { firstName: 'Alex', lastName: 'Thompson', email: 'alex@example.com' },
            userRole: 'Mentee',
            sessionId: 'sess_' + Math.random().toString(36).substr(2, 9),
            pageUrl: '/diet',
            ipAddress: '192.168.1.105'
        }
    ],

    // Sample mentor applications
    mentorApplications: [
        {
            _id: 'app_' + Math.random().toString(36).substr(2, 9),
            firstName: 'Dr. Jessica',
            lastName: 'Rodriguez',
            email: 'jessica.rodriguez@example.com',
            specialty: 'Nutrition and Dietetics',
            experience: '8 years in clinical nutrition',
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2), // 2 days ago
            status: 'pending'
        },
        {
            _id: 'app_' + Math.random().toString(36).substr(2, 9),
            firstName: 'Mark',
            lastName: 'Anderson',
            email: 'mark.anderson@example.com',
            specialty: 'Fitness Training',
            experience: '5 years personal training experience',
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
            status: 'pending'
        }
    ],

    /**
     * Get fallback data based on the API endpoint
     */
    getFallbackData(endpoint) {
        switch (endpoint) {
            case '/api/users/count':
                return { count: this.statistics.users, success: true };
            
            case '/api/users/count?role=Mentor':
                return { count: this.statistics.mentors, success: true };
            
            case '/api/mentor-applications/count':
                return { count: this.statistics.applications, success: true };
            
            case '/api/recipes/count':
                return { count: this.statistics.recipes, success: true };
            
            case '/api/logs/analytics/logs':
                return { logs: this.activities, success: true };
            
            case '/api/logs/analytics/user-distribution':
                return { 
                    labels: this.userDistribution.labels,
                    data: this.userDistribution.data,
                    success: true 
                };
            
            case '/api/mentor-applications':
                return { applications: this.mentorApplications, success: true };
            
            default:
                if (endpoint.includes('/api/logs/analytics/user-growth')) {
                    const period = endpoint.includes('period=week') ? 'week' : 
                                  endpoint.includes('period=year') ? 'year' : 'month';
                    return {
                        success: true,
                        data: this.userGrowth[period].labels.map((label, index) => ({
                            label,
                            count: this.userGrowth[period].data[index]
                        }))
                    };
                }
                return { error: 'Endpoint not found', success: false };
        }
    },

    /**
     * Simulate API delay for more realistic experience
     */
    async getDelayedData(endpoint, delay = 500) {
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.getFallbackData(endpoint);
    }
};

console.log('Admin fallback data loaded');
