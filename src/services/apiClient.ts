/**
 * API readiness for optional integrations. Property valuation is connected
 * directly through propertyPredictionService and VITE_ML_API_URL.
 */
export const INTEGRATION_READINESS = {
  conversationalAiEndpoint: "",
  aiImageEndpoint: "",
  mlValuationEndpoint:
    import.meta.env.VITE_ML_API_URL?.replace(/\/$/, "") ||
    (import.meta.env.DEV ? "http://127.0.0.1:5000" : ""),
  exchangeRateEndpoint: "",
};

export const ML_API_URL = INTEGRATION_READINESS.mlValuationEndpoint;
