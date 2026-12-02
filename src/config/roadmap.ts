/**
 * Clouds planned for later phases. Shown on Home as "coming next" until a cloud
 * with the same slug exists in the database. Adding a cloud needs content, not code.
 */
export const ROADMAP_CLOUDS = [
  { slug: "sales-cloud", name: "Sales Cloud", summary: "Lead-to-cash: territories, forecasting, opportunity management, CPQ touchpoints and revenue intelligence." },
  { slug: "experience-cloud", name: "Experience Cloud", summary: "Portals and sites: licensing, external sharing, LWR vs Aura, guest security and scale." },
  { slug: "public-sector", name: "Public Sector Solutions", summary: "Licensing and permitting, benefits management, inspections and grants on the Public Sector data model." },
] as const;

/** Salesforce Core tracks planned for later batches. Shown on Home under "Salesforce Core" until they exist. */
export const ROADMAP_CORE = [
  { slug: "integration-data", name: "Integration & data", summary: "Integration patterns with interview scenarios, Bulk API, Salesforce Connect and external objects, big objects, Data Loader." },
  { slug: "identity-sso", name: "Identity & SSO", summary: "Authentication and authorization, OAuth flows, Connected Apps and External Client Apps, SAML and OpenID Connect SSO." },
  { slug: "security-design", name: "Security design", summary: "Sharing model, field and object security, encryption, monitoring and secure Apex." },
  { slug: "automation", name: "Automation", summary: "Flows, approval processes, orchestration, and choosing between Flow and Apex." },
] as const;

