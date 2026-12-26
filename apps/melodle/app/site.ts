const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const url = process.env.SITE_URL || (productionHost && `https://${productionHost}`);

export const siteUrl = url ? new URL(url) : undefined;
