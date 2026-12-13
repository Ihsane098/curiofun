/* CurioFun — services métier. Les requêtes HTTP sont centralisées dans api-client.js. */

const learningApi = {
    getPlacementQuestions: () => apiRequest(APP_CONFIG.endpoints.placementQuestions),
    evaluatePlacement: answers => apiRequest(APP_CONFIG.endpoints.placementEvaluate, {
        method: 'POST',
        body: { answers },
        timeoutMs: APP_CONFIG.aiRequestTimeoutMs
    }),
    getPlacementResult: () => apiRequest(APP_CONFIG.endpoints.placementResult),

    getPreferences: () => apiRequest(APP_CONFIG.endpoints.learningPreferences),
    updatePreferences: preferences => apiRequest(APP_CONFIG.endpoints.learningPreferences, {
        method: 'PATCH',
        body: preferences
    }),

    getWorlds: () => apiRequest(APP_CONFIG.endpoints.worlds),
    getWorldProgress: id => apiRequest(APP_CONFIG.endpoints.worldProgress(id)),
    getWorldPlan: id => apiRequest(APP_CONFIG.endpoints.learningPlan(id)),
    completeWorld: worldId => apiRequest(APP_CONFIG.endpoints.worldComplete(worldId), {
        method: 'POST',
        body: {}
    }),

    getContent: contentId => apiRequest(APP_CONFIG.endpoints.learningContent(contentId)),
    getLesson: (worldId, objectiveId = null) => apiRequest(APP_CONFIG.endpoints.lesson, {
        method: 'POST',
        body: { worldId, ...(objectiveId ? { objectiveId } : {}) },
        timeoutMs: APP_CONFIG.aiRequestTimeoutMs
    }),
    getExercises: (worldId, lessonId) => apiRequest(APP_CONFIG.endpoints.exercises, {
        method: 'POST',
        body: { worldId, lessonId },
        timeoutMs: APP_CONFIG.aiRequestTimeoutMs
    }),
    getStory: worldId => apiRequest(APP_CONFIG.endpoints.story, {
        method: 'POST',
        body: { worldId },
        timeoutMs: APP_CONFIG.aiRequestTimeoutMs
    }),
    submit: payload => apiRequest(APP_CONFIG.endpoints.learningSubmit, {
        method: 'POST',
        body: payload
    }),

    getExplanation: (worldId, objectiveId) => apiRequest(APP_CONFIG.endpoints.explanation, {
        method: 'POST',
        body: { worldId, objectiveId },
        timeoutMs: APP_CONFIG.aiRequestTimeoutMs
    }),
    checkExplanation: (explanationId, selectedOptionId) => apiRequest(APP_CONFIG.endpoints.explanationCheck, {
        method: 'POST',
        body: { explanationId, selectedOptionId }
    }),

    getTopics: () => apiRequest(APP_CONFIG.endpoints.lumiTopics),
    getProgress: () => apiRequest(APP_CONFIG.endpoints.learningProgress),
    getParentDashboard: childId => apiRequest(APP_CONFIG.endpoints.parentDashboard(childId)),
    getChildProgress: childId => apiRequest(APP_CONFIG.endpoints.learningChildProgress(childId)),
    markPresence: () => apiRequest(APP_CONFIG.endpoints.learningPresence, { method: 'POST', body: {} }),

    practice: (payload, options = {}) => apiRequest(APP_CONFIG.endpoints.practice, {
        method: 'POST',
        body: payload,
        timeoutMs: APP_CONFIG.aiRequestTimeoutMs,
        signal: options.signal
    })
};

/* Les clés IA et les prompts restent exclusivement côté serveur. */
async function callAIModelJSON() {
    throw new ApiError('Les contenus pédagogiques doivent être générés par les routes dédiées de Lumi.');
}
