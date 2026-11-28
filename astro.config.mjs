import { defineConfig } from 'astro/config';

// GitHub supplies owner/repository to Actions. User sites live at the root.
const [repositoryOwner, repo = ''] = (process.env.GITHUB_REPOSITORY || '').split('/');
const owner = repositoryOwner || 'ZhuoxiChen09';
const isProject = repo && repo.toLowerCase() !== owner.toLowerCase() + '.github.io';

export default defineConfig({
  site: process.env.SITE_URL || `https://${owner.toLowerCase()}.github.io`,
  base: process.env.SITE_BASE || (isProject ? `/${repo}/` : '/'),
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
