import { supabaseClient } from "./supabaseClient";
import type { CurrencyCode } from "./currencyService";
import type { PropertyPredictionInput, PropertyPredictionResult } from "./propertyPredictionService";
import type { ConstructionCostResult } from "./constructionCostService";
import type { MaterialCalculationResult } from "./materialCalculatorService";

interface ProjectSnapshot {
  userId: string;
  projectId: string;
  projectName: string;
  landInfo: object;
  constructionConfig: Record<string, unknown>;
  houseDesignInput: object;
  currency: CurrencyCode;
  constructionResult: ConstructionCostResult;
  materialResult: MaterialCalculationResult;
}

export async function saveProjectSnapshot(snapshot: ProjectSnapshot): Promise<void> {
  if (!supabaseClient) throw new Error("Supabase is not configured.");
  const { error: projectError } = await supabaseClient.from("house_projects").upsert({
    id: snapshot.projectId,
    user_id: snapshot.userId,
    project_name: snapshot.projectName,
    project_data: {
      land_info: snapshot.landInfo,
      construction_config: snapshot.constructionConfig,
      currency: snapshot.currency,
    },
  }, { onConflict: "id" });
  if (projectError) throw projectError;

  const { error: designError } = await supabaseClient.from("architectural_design_records").upsert({
    user_id: snapshot.userId,
    project_id: snapshot.projectId,
    design_input: snapshot.houseDesignInput,
  }, { onConflict: "project_id" });
  if (designError) throw designError;

  const { error: budgetError } = await supabaseClient.from("construction_budgets").upsert({
    user_id: snapshot.userId,
    project_id: snapshot.projectId,
    currency: snapshot.currency,
    estimated_total: snapshot.constructionResult.expectedBudget,
    budget_data: {
      construction: snapshot.constructionResult,
      materials: snapshot.materialResult,
      construction_config: snapshot.constructionConfig,
    },
  }, { onConflict: "project_id" });
  if (budgetError) throw budgetError;
}

export async function savePredictionHistory(
  userId: string,
  form: PropertyPredictionInput,
  result: PropertyPredictionResult,
  currency: CurrencyCode
): Promise<void> {
  if (!supabaseClient) throw new Error("Supabase is not configured.");
  const { error } = await supabaseClient.from("house_price_prediction_history").insert({
    user_id: userId,
    input_data: form as unknown as Record<string, unknown>,
    predicted_price_usd: result.predictedPriceUsd,
    displayed_price: result.estimatedPrice,
    currency,
  });
  if (error) throw error;
}
