/* =====================================================================
   CONFIGURATION GLOBALE CURIOFUN • ENGLISHQUEST
===================================================================== */

// En local, le frontend communique avec le backend Node.js sur le port 3000.
// Pour un backend hébergé, définir window.CURIOFUN_API_BASE_URL avant ce fichier.
const APP_CONFIG = {
    appName: 'CurioFun • EnglishQuest',
    storageKeys: {
        auth: 'curiofun_auth_session_v1',
        progress: 'curiofun_progress_v1'
    },
    backendBaseUrl:
        (typeof window !== 'undefined' && window.CURIOFUN_API_BASE_URL)
            ? String(window.CURIOFUN_API_BASE_URL).replace(/\/$/, '')
            : (typeof window !== 'undefined' &&
               ['localhost', '127.0.0.1'].includes(window.location.hostname))
                ? 'http://localhost:3000'
                : '',
    endpoints: {
        parentRegister: '/auth/register',
        parentLogin: '/auth/login',
        childLogin: '/children/login',
        children: '/children',
        levelTestQuestions: '/api/level-test/questions',
        levelTestEvaluate: '/api/level-test/evaluate',
        lumiStory: '/api/lumi/story',
        lumiTopics: '/api/lumi/topics',
        lumiPractice: '/api/lumi/practice'
    },
    // Les échanges vocaux ne sont pas enregistrés par défaut.
    voiceDb: {
        enabled: false
    }
};
