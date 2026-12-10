// Apache silo identifiers. People are identity-map entries; projects and
// groups are graph-only (like IETF groups/documents). Silo ids are URNs so the
// map and the graph use one convention.
export const APACHE_PERSON_SILO = 'urn:apache:person:'
export const APACHE_GROUP_SILO = 'urn:apache:group:'
export const APACHE_PROJECT_SILO = 'urn:apache:project:'

export function apacheSiloId(
  kind: 'person' | 'group' | 'project',
  value: string,
): string {
  const prefix =
    kind === 'person'
      ? APACHE_PERSON_SILO
      : kind === 'group'
        ? APACHE_GROUP_SILO
        : APACHE_PROJECT_SILO
  return `${prefix}${value}`
}
