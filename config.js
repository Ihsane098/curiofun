/* CurioFun — configuration unique du frontend */
const isLocalFrontend = ['localhost', '127.0.0.1'].includes(window.location.hostname);
const configuredBackendUrl = window.CURIOFUN_API_BASE_URL ||
    (isLocalFrontend
        ? 'http://localhost:3000'
        : 'https://7tkk07xt-3000.uks1.devtunnels.ms');

const APP_CONFIG = Object.freeze({
    appName: 'CurioFun',
    backendBaseUrl: configuredBackendUrl.replace(/\/$/, ''),
    storageKeys: {
        auth: 'curiofun_auth_session_v2',
        preferences: 'curiofun_preferences_v1'
    },
    endpoints: {
        register: '/auth/register',
        login: '/auth/login',
        parentProfile: '/auth/profile',
        parentPassword: '/auth/password',
        children: '/children',
        childLogin: '/children/login',
        childSession: id => `/children/${encodeURIComponent(id)}/session`,
        child: id => `/children/${encodeURIComponent(id)}`,
        childPin: id => `/children/${encodeURIComponent(id)}/pin`,
        placementQuestions: '/api/level-test/questions',
        placementEvaluate: '/api/level-test/evaluate',
        placementResult: '/api/level-test/result',
        learningPreferences: '/api/learning/preferences',
        worlds: '/api/worlds',
        worldProgress: id => `/api/worlds/${encodeURIComponent(id)}/progress`,
        worldComplete: id => `/api/worlds/${encodeURIComponent(id)}/complete`,
        learningPlan: id => `/api/learning/worlds/${encodeURIComponent(id)}/plan`,
        learningContent: id => `/api/learning/contents/${encodeURIComponent(id)}`,
        lesson: '/api/lumi/lesson',
        exercises: '/api/lumi/exercises',
        story: '/api/lumi/story',
        explanation: '/api/lumi/explanation',
        explanationCheck: '/api/lumi/explanation/check',
        practice: '/api/lumi/practice',
        lumiTopics: '/api/lumi/topics',
        learningSubmit: '/api/learning/submit',
        learningSkills: '/api/learning/skills',
        learningProgress: '/api/learning/progress',
        learningChildProgress: id => `/api/learning/children/${encodeURIComponent(id)}/progress`,
        parentDashboard: id => `/api/learning/children/${encodeURIComponent(id)}/dashboard`,
        learningPresence: '/api/learning/presence',
        learningCatalog: '/api/learning/catalog'
    },
    requestTimeoutMs: 15000,
    aiRequestTimeoutMs: 90000
});
