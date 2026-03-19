import { ReflectionNote } from "../types.js";

export function reflect(
  confidence: number,
  strengths: string[],
  blindSpots: string[],
  nextChecks: string[],
): ReflectionNote {
  return {
    confidence,
    strengths,
    blindSpots,
    nextChecks,
  };
}
