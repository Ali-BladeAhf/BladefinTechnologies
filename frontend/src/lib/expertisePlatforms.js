/**
 * Single source of truth for Home → Our Expertise / Platforms logos.
 * Used by the public marquee and Open Roles job icon picker.
 * Iconify CDN SVGs (+ one local Power Platform SVG).
 */

export const POWER_PLATFORM_SRC = '/images/logos/power-apps.svg'

/** Flat list matching PlatformsWeDeliver marquee rows */
export const EXPERTISE_PLATFORMS = [
  { id: 'dynamics365', name: 'Dynamics 365', icon: 'simple-icons/dynamics365', color: '#002050' },
  { id: 'power-platform', name: 'Power Platform', src: POWER_PLATFORM_SRC },
  { id: 'powerbi', name: 'Power BI', icon: 'logos/microsoft-power-bi' },
  { id: 'azure', name: 'Azure', icon: 'logos/microsoft-azure' },
  { id: 'azuredevops', name: 'Azure DevOps', icon: 'simple-icons/azuredevops', color: '#0078D7' },
  { id: 'copilot', name: 'Microsoft Copilot', icon: 'thesvg-color/microsoft-copilot' },
  { id: 'dotnet', name: '.NET', icon: 'logos/dotnet' },
  { id: 'salesforce', name: 'Salesforce', icon: 'logos/salesforce' },
  { id: 'python', name: 'Python', icon: 'logos/python' },
  { id: 'tensorflow', name: 'TensorFlow', icon: 'logos/tensorflow' },
  { id: 'pytorch', name: 'PyTorch', icon: 'logos/pytorch-icon' },
  { id: 'scikitlearn', name: 'scikit-learn', icon: 'simple-icons/scikitlearn', color: '#F7931E' },
  { id: 'numpy', name: 'NumPy', icon: 'logos/numpy' },
  { id: 'pandas', name: 'Pandas', icon: 'logos/pandas' },
  { id: 'jupyter', name: 'Jupyter', icon: 'logos/jupyter' },
  { id: 'fastapi', name: 'FastAPI', icon: 'simple-icons/fastapi', color: '#009688' },
  { id: 'aws', name: 'AWS', icon: 'logos/aws' },
  { id: 'google-cloud', name: 'Google Cloud', icon: 'logos/google-cloud' },
  { id: 'react', name: 'React', icon: 'logos/react' },
  { id: 'nodejs', name: 'Node.js', icon: 'logos/nodejs-icon' },
  { id: 'postgresql', name: 'PostgreSQL', icon: 'logos/postgresql' },
  { id: 'mysql', name: 'MySQL', icon: 'logos/mysql-icon' },
  { id: 'mongodb', name: 'MongoDB', icon: 'logos/mongodb-icon' },
  { id: 'redis', name: 'Redis', icon: 'logos/redis' },
  { id: 'snowflake', name: 'Snowflake', icon: 'logos/snowflake-icon' },
  { id: 'databricks', name: 'Databricks', icon: 'logos/databricks-icon' },
  { id: 'graphql', name: 'GraphQL', icon: 'logos/graphql' },
  { id: 'elasticsearch', name: 'Elastic', icon: 'logos/elasticsearch' },
  { id: 'docker', name: 'Docker', icon: 'logos/docker-icon' },
  { id: 'kubernetes', name: 'Kubernetes', icon: 'logos/kubernetes' },
  { id: 'terraform', name: 'Terraform', icon: 'logos/terraform-icon' },
  { id: 'grafana', name: 'Grafana', icon: 'logos/grafana' },
]

/** Same order as the public three-row marquee */
export const EXPERTISE_PLATFORM_ROWS = [
  EXPERTISE_PLATFORMS.slice(0, 6),
  EXPERTISE_PLATFORMS.slice(6, 16),
  EXPERTISE_PLATFORMS.slice(16),
]

/** Build Iconify (or local) SVG URL — same pattern as public Expertise. */
export function iconifyLogoUrl(platform) {
  if (!platform) return ''
  if (platform.src) return platform.src
  const icon = platform.icon || platform.path
  if (!icon) return ''
  const base = `https://api.iconify.design/${icon}.svg`
  return platform.color
    ? `${base}?color=${encodeURIComponent(platform.color)}`
    : base
}
