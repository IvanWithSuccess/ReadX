import { describe, expect, it } from 'vitest';
import { getLandingPageUrl, resolveGithubRepoUrl } from '../src/config/app-meta';

describe('App metadata & GitHub URL resolution', () => {
  it('prefers explicit build-time GitHub URL', () => {
    expect(resolveGithubRepoUrl('https://github.com/ivan/Unline/')).toBe('https://github.com/ivan/Unline');
  });

  it('infers GitHub repository URL from github.io Pages host', () => {
    expect(
      resolveGithubRepoUrl('', { hostname: 'ivan.github.io', pathname: '/Unline/about.html' }),
    ).toBe('https://github.com/ivan/Unline');

    expect(
      resolveGithubRepoUrl('', { hostname: 'ivan.github.io', pathname: '/' }),
    ).toBe('https://github.com/ivan/ivan.github.io');
  });

  it('returns relative landing page URL safe for GitHub Pages subpath', () => {
    expect(getLandingPageUrl()).toBe('./about.html');
  });
});

