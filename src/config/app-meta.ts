export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
export const BUILD_TIME = typeof __BUILD_TIME__ !== 'undefined' ? __BUILD_TIME__ : '';

/**
 * Optional opt-in feedback webhook (e.g. a free Formspree endpoint like
 * "https://formspree.io/f/your_id"). Only ever called when a user explicitly
 * clicks Submit inside the Feedback dialog — zero background tracking.
 * When empty, feedback opens a pre-filled GitHub Issue instead.
 */
export const FEEDBACK_ENDPOINT = (import.meta.env?.VITE_FEEDBACK_ENDPOINT ?? '').trim();

const FALLBACK_GITHUB_URL = 'https://github.com/IvanWithSuccess/Unline';

/**
 * Resolves the GitHub repository URL automatically:
 * 1. Explicit build-time `VITE_GITHUB_URL` or GitHub Actions `GITHUB_REPOSITORY`
 * 2. Runtime inference when hosted on `<owner>.github.io/<repo>`
 * 3. Clean fallback URL for local development
 */
export function resolveGithubRepoUrl(
  buildUrl = typeof __GITHUB_URL__ !== 'undefined' ? __GITHUB_URL__ : '',
  locationLike?: { hostname: string; pathname: string },
): string {
  if (buildUrl) return buildUrl.replace(/\/+$/, '');

  const loc = locationLike ?? (typeof window !== 'undefined' ? window.location : undefined);
  if (loc && loc.hostname.endsWith('.github.io')) {
    const owner = loc.hostname.replace(/\.github\.io$/i, '');
    const firstSegment = loc.pathname.split('/').filter(Boolean)[0];
    if (owner && firstSegment && !firstSegment.endsWith('.html')) {
      return `https://github.com/${owner}/${firstSegment}`;
    }
    if (owner) {
      return `https://github.com/${owner}/${owner}.github.io`;
    }
  }

  return FALLBACK_GITHUB_URL;
}

export function getLandingPageUrl(): string {
  return './about.html';
}

