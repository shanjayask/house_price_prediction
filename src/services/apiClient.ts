/**
<<<<<<< HEAD
 * API readiness for optional integrations. Property valuation is connected
 * directly through propertyPredictionService and VITE_ML_API_URL.
=======
 * Frontend-only API readiness layer.
 * External AI image generation, conversational AI, and ML prediction endpoints
 * are intentionally left disconnected until the user connects their own backend.
>>>>>>> origin/main
 */
export const INTEGRATION_READINESS = {
  conversationalAiEndpoint: "",
  aiImageEndpoint: "",
<<<<<<< HEAD
  mlValuationEndpoint: import.meta.env.VITE_ML_API_URL || "http://127.0.0.1:5000",
=======
  mlValuationEndpoint: "",
>>>>>>> origin/main
  exchangeRateEndpoint: "",
};
