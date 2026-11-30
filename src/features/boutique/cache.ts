export function tagBoutique(businessId: string) {
  return `boutique:${businessId}`;
}

export function tagAdresse(slug: string) {
  return `boutique-adresse:${slug.toLowerCase()}`;
}
