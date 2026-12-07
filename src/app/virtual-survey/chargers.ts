import "server-only";

import { getResidentialCatalog } from "@/lib/catalog/queries";
import type { SurveyCharger } from "@/components/survey/survey-app";

/** Active home chargers for the survey's charger picker. */
export async function getSurveyChargers(): Promise<SurveyCharger[]> {
  const products = await getResidentialCatalog();
  return products.map((p) => ({ id: p.id, name: p.name, brand: p.brand, image: p.image }));
}
