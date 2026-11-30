export function getRegulationTopic(parts: Array<string | undefined>): string {
  return parts
    .map(part => part?.trim())
    .filter(Boolean)
    .join(' - ')
}
