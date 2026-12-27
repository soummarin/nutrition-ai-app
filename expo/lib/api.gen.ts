// Generated from src/routes/api/public/ by `npm run gen:api`; do not edit.
import { api, setTokenProvider } from "./api-client";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./api-client";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface AnalyzeMealPhotoInput {
  imageBase64: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
}
export interface AnalyzeMealPhotoOutput {
  name: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  healthScore: number;
  warnings: string[];
  items: {
    name: string;
    grams: number;
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }[];
}
/** Estimates the foods, calories and macros in one meal photo. Counts against the daily AI limit. */
export function analyzeMealPhoto(input: AnalyzeMealPhotoInput): Promise<AnalyzeMealPhotoOutput> {
  return api.post<AnalyzeMealPhotoOutput>(`/api/public/analyze`, input);
}

export interface AskCoachInput {
  /**
   * @minItems 1
   * @maxItems 30
   */
  messages: {
    role: "user" | "assistant";
    content: string;
  }[];
}
export interface AskCoachOutput {
  reply: string;
}
/** Answers the latest message of a coach conversation. Counts against the daily AI limit. */
export function askCoach(input: AskCoachInput): Promise<AskCoachOutput> {
  return api.post<AskCoachOutput>(`/api/public/coach`, input);
}

export interface CreateMealInput {
  name: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  healthScore?: number;
  eatenAt?: string;
  /**
   * @maxItems 40
   */
  items?: {
    name: string;
    grams: number;
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  }[];
}
export interface CreateMealOutput {
  id: string;
  eatenAt: string;
  name: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  healthScore: number | null;
}
/** Logs one meal for the caller, eaten at `eatenAt` or now. */
export function createMeal(input: CreateMealInput): Promise<CreateMealOutput> {
  return api.post<CreateMealOutput>(`/api/public/meals`, input);
}

export interface DeleteAccountOutput {
  deleted: true | "__unknown__";
}
/** Deletes the caller's account with their meals, goals, recipes and meal photos. Cannot be undone. */
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`).then((data) => _knownEnums(data, {"props":{"deleted":{"enum":[true]}}}) as DeleteAccountOutput);
}

export interface DeleteMealInput {
  id: string;
}
export interface DeleteMealOutput {
  id: string;
}
/** Deletes one of the caller's meals and its photo. */
export function deleteMeal(input: DeleteMealInput): Promise<DeleteMealOutput> {
  return api.delete<DeleteMealOutput>(`/api/public/meals` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetProfileOutput {
  displayName: string | null;
  targets: {
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  } | null;
  goals: {
    sex: "male" | "female" | "other" | "__unknown__";
    age: number;
    heightCm: number;
    weightKg: number;
    activityLevel: "sedentary" | "light" | "moderate" | "active" | "very_active" | "__unknown__";
    goal: "lose" | "maintain" | "gain" | "recomp" | "__unknown__";
  } | null;
}
/** The caller's name, goals and daily targets; goals and targets are null until they set them. */
export function getProfile(): Promise<GetProfileOutput> {
  return api.get<GetProfileOutput>(`/api/public/profile`).then((data) => _knownEnums(data, {"props":{"goals":{"anyOf":{"object":{"props":{"sex":{"enum":["male","female","other"]},"activityLevel":{"enum":["sedentary","light","moderate","active","very_active"]},"goal":{"enum":["lose","maintain","gain","recomp"]}}}}}}}) as GetProfileOutput);
}

export interface ListMealsInput {
  from: string;
  to?: string;
}
export interface ListMealsOutput {
  meals: {
    id: string;
    eatenAt: string;
    name: string;
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    healthScore: number | null;
  }[];
}
/** The caller's meals eaten at or after `from` and before `to`, newest first. */
export function listMeals(input: ListMealsInput): Promise<ListMealsOutput> {
  return api.get<ListMealsOutput>(`/api/public/meals` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface SaveGoalsInput {
  sex: "male" | "female" | "other";
  age: number;
  heightCm: number;
  weightKg: number;
  activityLevel: "sedentary" | "light" | "moderate" | "active" | "very_active";
  goal: "lose" | "maintain" | "gain" | "recomp";
}
export interface SaveGoalsOutput {
  displayName: string | null;
  targets: {
    kcal: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
  } | null;
  goals: {
    sex: "male" | "female" | "other" | "__unknown__";
    age: number;
    heightCm: number;
    weightKg: number;
    activityLevel: "sedentary" | "light" | "moderate" | "active" | "very_active" | "__unknown__";
    goal: "lose" | "maintain" | "gain" | "recomp" | "__unknown__";
  } | null;
}
/** Saves the caller's measurements and goal, and recomputes their daily targets. */
export function saveGoals(input: SaveGoalsInput): Promise<SaveGoalsOutput> {
  return api.put<SaveGoalsOutput>(`/api/public/profile`, input).then((data) => _knownEnums(data, {"props":{"goals":{"anyOf":{"object":{"props":{"sex":{"enum":["male","female","other"]},"activityLevel":{"enum":["sedentary","light","moderate","active","very_active"]},"goal":{"enum":["lose","maintain","gain","recomp"]}}}}}}}) as SaveGoalsOutput);
}
