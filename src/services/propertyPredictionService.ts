
import { QUALITY_TIERS, RATE_REFERENCE_DATE } from "../data/regionalRates";
import { convertToSqFt } from "../utils/unitConversion";
import { convertFromUsd, type CurrencyCode } from "./currencyService";
import { ML_API_URL } from "./apiClient";

export interface PropertyPredictionInput {
  locationAddress: string;
  country: string;
  state: string;
  city: string;
  propertyType: string;
  landArea: number | string;
  landUnit: string;
  builtUpArea: number | string;
  bedrooms: number;
  bathrooms: number;
  floors: number;
  propertyAge: number;
  parkingAvailable: string;
  condition: string;
  constructionQuality: string;
  furnishing: string;
}

export interface PropertyPredictionResult {
  predictedPriceUsd: number;
  isMachineLearningPrediction: boolean;
  sourceLabel: string;
  referenceDate: string;
  landAreaSqFt: number;
  builtUpSqFt: number;
  estimatedPrice: number;
  minPrice: number;
  maxPrice: number;
  pricePerSqFt: number;
  comparisonTiers: { label: string; value: number }[];
  factors: { factor: string; impact: string; effect: string }[];
}

interface PredictionApiResponse {
  status?: string;
  predicted_price_usd?: number;
  error?: string;
}

export async function predictPropertyPrice(
  form: PropertyPredictionInput,
  currencyCode: CurrencyCode
): Promise<PropertyPredictionResult> {

  if (!ML_API_URL) {
    throw new Error("The prediction service is not configured. Set VITE_ML_API_URL to your deployed Render backend URL in Vercel.");
  }

  const landAreaSqFt = convertToSqFt(form.landArea, form.landUnit);
  const builtUpSqFt = parseFloat(String(form.builtUpArea)) || 0;

  // Convert frontend quality and condition choices into model scores.
  const qualityTier = QUALITY_TIERS[form.constructionQuality];
  const qualityMultiplier = qualityTier?.multiplier || 1;

  const qualityScore = Math.max(
    1,
    Math.min(10, Math.round(6 + (qualityMultiplier - 1) * 10))
  );

  const conditionScores: Record<string, number> = {
    Excellent: 9,
    Good: 7,
    Fair: 5,
    "Needs Renovation": 3,
  };

  const conditionScore = conditionScores[form.condition] || 5;

  // Send property details to the Python ML backend.
  let response: Response;
  try {
    response = await fetch(`${ML_API_URL}/predict`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        land_area_sqft: landAreaSqFt,
        built_up_area_sqft: builtUpSqFt,
        bedrooms: Number(form.bedrooms) || 3,
        bathrooms: Number(form.bathrooms) || 2,
        property_age: Number(form.propertyAge) || 0,
        quality_score: qualityScore,
        condition_score: conditionScore,
      }),
    });
  } catch {
    throw new Error("The prediction service is unavailable. Check that the configured backend is running and try again.");
  }

  let data: PredictionApiResponse;
  try {
    data = await response.json() as PredictionApiResponse;
  } catch {
    throw new Error("The prediction service returned an unreadable response.");
  }

  if (!response.ok || data.status !== "success") {
    throw new Error(data.error || "Unable to calculate property prediction.");
  }

  if (
    typeof data.predicted_price_usd !== "number" ||
    !Number.isFinite(data.predicted_price_usd)
  ) {
    throw new Error("The prediction API returned an invalid price.");
  }

  // Convert the model's USD prediction into the selected currency.
  const predictedUsd = data.predicted_price_usd;

  const estimatedPrice = Math.round(
    convertFromUsd(predictedUsd, currencyCode)
  );

  const minPrice = Math.round(
    convertFromUsd(predictedUsd * 0.91, currencyCode)
  );

  const maxPrice = Math.round(
    convertFromUsd(predictedUsd * 1.11, currencyCode)
  );

  const pricePerSqFt = Math.round(
    convertFromUsd(predictedUsd / builtUpSqFt, currencyCode)
  );

  const comparisonTiers = [
    {
      label: "Budget Tier",
      value: Math.round(convertFromUsd(predictedUsd * 0.78, currencyCode)),
    },
    {
      label: "Subject Property",
      value: estimatedPrice,
    },
    {
      label: "Micro-Market Avg",
      value: Math.round(convertFromUsd(predictedUsd * 1.05, currencyCode)),
    },
    {
      label: "Luxury Benchmark",
      value: Math.round(convertFromUsd(predictedUsd * 1.32, currencyCode)),
    },
  ];

  const factors = [
    {
      factor: "Location & Property Details",
      impact: `${form.city || form.state}, ${form.country}`,
      effect: "Location is not directly modelled",
    },
    {
      factor: "Built-Up & Land Area",
      impact: `${builtUpSqFt.toLocaleString()} sq. ft. built-up on ${landAreaSqFt.toLocaleString()} sq. ft. land`,
      effect: "Used in model prediction",
    },
    {
      factor: "Bedrooms & Bathrooms",
      impact: `${form.bedrooms} bedrooms · ${form.bathrooms} bathrooms`,
      effect: "Property configuration",
    },
    {
      factor: "Construction Quality",
      impact: qualityTier?.label || form.constructionQuality,
      effect: `Model quality score: ${qualityScore}/10`,
    },
    {
      factor: "Condition & Property Age",
      impact: `${form.condition} · ${form.propertyAge} years`,
      effect: `Model condition score: ${conditionScore}/10`,
    },
  ];

  return {
    predictedPriceUsd: predictedUsd,
    isMachineLearningPrediction: true,
    sourceLabel: "Gradient Boosting Machine Learning Model (Experimental)",
    referenceDate: RATE_REFERENCE_DATE,
    landAreaSqFt,
    builtUpSqFt,
    estimatedPrice,
    minPrice,
    maxPrice,
    pricePerSqFt,
    comparisonTiers,
    factors,
  };
}
