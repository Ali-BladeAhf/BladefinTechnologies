/**
 * Open Roles card icons.
 * Expertise group is derived from the same shared list as public
 * Home → Our Expertise (`lib/expertisePlatforms.js`) — Iconify SVGs.
 */

import {
  EXPERTISE_PLATFORMS,
  iconifyLogoUrl,
} from '../../lib/expertisePlatforms'

function iconUrl(icon, color) {
  return iconifyLogoUrl({ icon, color })
}

function option({ id, label, path, color, src, iconify }) {
  const resolvedSrc = src || iconUrl(path, color)
  return {
    id,
    label,
    /** Iconify id for AppIcon fallback; optional for local SVGs */
    icon: iconify || (path ? path.replace('/', ':') : null),
    color,
    src: resolvedSrc,
    path: path || null,
  }
}

/** Exact set from public Platforms / Our Expertise (shared source) */
const EXPERTISE_ICONS = EXPERTISE_PLATFORMS.map((platform) =>
  option({
    id: platform.id,
    label: platform.name,
    path: platform.icon || null,
    color: platform.color,
    src: platform.src,
    iconify: platform.icon ? platform.icon.replace('/', ':') : null,
  }),
)

/** Extra Microsoft / career-related icons used elsewhere on the site */
const EXTRA_PROJECT_ICONS = [
  option({
    id: 'dynamics365-color',
    label: 'Dynamics 365 (color)',
    path: 'thesvg-color/microsoft-dynamics-365',
    iconify: 'thesvg-color:microsoft-dynamics-365',
  }),
  option({
    id: 'powerapps',
    label: 'Power Apps',
    path: 'simple-icons/powerapps',
    color: '#744800',
  }),
  option({
    id: 'powerautomate',
    label: 'Power Automate',
    path: 'simple-icons/powerautomate',
    color: '#0066FF',
  }),
  option({
    id: 'powerbi-simple',
    label: 'Power BI (mono)',
    path: 'simple-icons/powerbi',
    color: '#F2C811',
  }),
  option({
    id: 'copilot-alt',
    label: 'Copilot (alt)',
    path: 'vscode-icons/file-type-copilot',
    iconify: 'vscode-icons:file-type-copilot',
  }),
  option({ id: 'microsoft', label: 'Microsoft', path: 'logos/microsoft-icon' }),
  option({
    id: 'office365',
    label: 'Microsoft 365',
    path: 'simple-icons/microsoftoffice',
    color: '#D83B01',
  }),
  option({
    id: 'sharepoint',
    label: 'SharePoint',
    path: 'simple-icons/microsoftsharepoint',
    color: '#038387',
  }),
  option({ id: 'teams', label: 'Microsoft Teams', path: 'logos/microsoft-teams' }),
  option({
    id: 'tensorflow-devicon',
    label: 'TensorFlow (alt)',
    path: 'devicon/tensorflow',
    iconify: 'devicon:tensorflow',
  }),
  option({
    id: 'openai',
    label: 'OpenAI',
    path: 'simple-icons/openai',
    color: '#412991',
  }),
  option({
    id: 'huggingface',
    label: 'Hugging Face',
    path: 'logos/hugging-face-icon',
  }),
]

/** Frontend / UI roles */
const FRONTEND_ICONS = [
  option({ id: 'html5', label: 'HTML5', path: 'logos/html-5' }),
  option({ id: 'css3', label: 'CSS3', path: 'logos/css-3' }),
  option({ id: 'javascript', label: 'JavaScript', path: 'logos/javascript' }),
  option({ id: 'typescript', label: 'TypeScript', path: 'logos/typescript-icon' }),
  option({ id: 'nextjs', label: 'Next.js', path: 'logos/nextjs-icon' }),
  option({ id: 'vue', label: 'Vue.js', path: 'logos/vue' }),
  option({ id: 'nuxt', label: 'Nuxt', path: 'logos/nuxt-icon' }),
  option({ id: 'angular', label: 'Angular', path: 'logos/angular-icon' }),
  option({ id: 'svelte', label: 'Svelte', path: 'logos/svelte-icon' }),
  option({ id: 'astro', label: 'Astro', path: 'logos/astro-icon' }),
  option({ id: 'remix', label: 'Remix', path: 'logos/remix-icon' }),
  option({ id: 'vite', label: 'Vite', path: 'logos/vitejs' }),
  option({ id: 'webpack', label: 'Webpack', path: 'logos/webpack' }),
  option({ id: 'babel', label: 'Babel', path: 'logos/babel' }),
  option({ id: 'sass', label: 'Sass', path: 'logos/sass' }),
  option({ id: 'less', label: 'Less', path: 'logos/less' }),
  option({ id: 'tailwind', label: 'Tailwind CSS', path: 'logos/tailwindcss-icon' }),
  option({ id: 'bootstrap', label: 'Bootstrap', path: 'logos/bootstrap' }),
  option({ id: 'mui', label: 'Material UI', path: 'logos/material-ui' }),
  option({ id: 'antd', label: 'Ant Design', path: 'logos/ant-design' }),
  option({
    id: 'shadcn',
    label: 'shadcn/ui',
    path: 'simple-icons/shadcnui',
    color: '#000000',
  }),
  option({ id: 'redux', label: 'Redux', path: 'logos/redux' }),
  option({ id: 'storybook', label: 'Storybook', path: 'logos/storybook-icon' }),
]

/** Backend / languages / APIs */
const BACKEND_ICONS = [
  option({
    id: 'express',
    label: 'Express',
    path: 'simple-icons/express',
    color: '#000000',
  }),
  option({ id: 'nestjs', label: 'NestJS', path: 'logos/nestjs' }),
  option({ id: 'java', label: 'Java', path: 'logos/java' }),
  option({ id: 'spring', label: 'Spring', path: 'logos/spring-icon' }),
  option({
    id: 'csharp',
    label: 'C#',
    path: 'devicon/csharp',
    iconify: 'devicon:csharp',
  }),
  option({ id: 'go', label: 'Go', path: 'logos/go' }),
  option({ id: 'php', label: 'PHP', path: 'logos/php' }),
  option({ id: 'laravel', label: 'Laravel', path: 'logos/laravel' }),
  option({ id: 'django', label: 'Django', path: 'logos/django-icon' }),
  option({ id: 'flask', label: 'Flask', path: 'logos/flask' }),
  option({ id: 'ruby', label: 'Ruby', path: 'logos/ruby' }),
  option({ id: 'rails', label: 'Rails', path: 'logos/rails' }),
  option({ id: 'rust', label: 'Rust', path: 'logos/rust' }),
  option({ id: 'kotlin', label: 'Kotlin', path: 'logos/kotlin-icon' }),
  option({ id: 'scala', label: 'Scala', path: 'logos/scala' }),
  option({ id: 'prisma', label: 'Prisma', path: 'logos/prisma' }),
]

/** Mobile */
const MOBILE_ICONS = [
  option({ id: 'flutter', label: 'Flutter', path: 'logos/flutter' }),
  option({ id: 'android', label: 'Android', path: 'logos/android-icon' }),
  option({ id: 'apple', label: 'Apple / iOS', path: 'logos/apple' }),
  option({ id: 'swift', label: 'Swift', path: 'logos/swift' }),
]

/** Databases & messaging */
const DATA_STORE_ICONS = [
  option({ id: 'mariadb', label: 'MariaDB', path: 'logos/mariadb' }),
  option({ id: 'oracle', label: 'Oracle', path: 'logos/oracle' }),
  option({
    id: 'sqlserver',
    label: 'SQL Server',
    path: 'simple-icons/microsoftsqlserver',
    color: '#CC2927',
  }),
  option({ id: 'cassandra', label: 'Cassandra', path: 'logos/cassandra' }),
  option({ id: 'neo4j', label: 'Neo4j', path: 'logos/neo4j' }),
  option({ id: 'kibana', label: 'Kibana', path: 'logos/kibana' }),
  option({ id: 'logstash', label: 'Logstash', path: 'logos/logstash' }),
  option({ id: 'rabbitmq', label: 'RabbitMQ', path: 'logos/rabbitmq-icon' }),
  option({ id: 'kafka', label: 'Kafka', path: 'logos/kafka-icon' }),
  option({ id: 'supabase', label: 'Supabase', path: 'logos/supabase-icon' }),
  option({ id: 'firebase', label: 'Firebase', path: 'logos/firebase' }),
]

/** Testing / QA */
const QA_ICONS = [
  option({ id: 'jest', label: 'Jest', path: 'logos/jest' }),
  option({ id: 'cypress', label: 'Cypress', path: 'logos/cypress-icon' }),
  option({ id: 'playwright', label: 'Playwright', path: 'logos/playwright' }),
  option({
    id: 'selenium',
    label: 'Selenium',
    path: 'simple-icons/selenium',
    color: '#43B02A',
  }),
  option({
    id: 'testing-library',
    label: 'Testing Library',
    path: 'logos/testing-library',
  }),
]

/** DevOps / SRE / Cloud ops */
const DEVOPS_ICONS = [
  option({ id: 'helm', label: 'Helm', path: 'logos/helm' }),
  option({ id: 'ansible', label: 'Ansible', path: 'logos/ansible' }),
  option({ id: 'vagrant', label: 'Vagrant', path: 'logos/vagrant' }),
  option({ id: 'jenkins', label: 'Jenkins', path: 'logos/jenkins' }),
  option({ id: 'circleci', label: 'CircleCI', path: 'logos/circleci' }),
  option({ id: 'travis', label: 'Travis CI', path: 'logos/travis-ci' }),
  option({ id: 'github-actions', label: 'GitHub Actions', path: 'logos/github-actions' }),
  option({ id: 'nginx', label: 'Nginx', path: 'logos/nginx' }),
  option({ id: 'apache', label: 'Apache', path: 'logos/apache' }),
  option({ id: 'prometheus', label: 'Prometheus', path: 'logos/prometheus' }),
  option({ id: 'datadog', label: 'Datadog', path: 'logos/datadog' }),
  option({ id: 'newrelic', label: 'New Relic', path: 'logos/new-relic-icon' }),
  option({ id: 'sentry', label: 'Sentry', path: 'logos/sentry-icon' }),
  option({ id: 'splunk', label: 'Splunk', path: 'logos/splunk' }),
  option({ id: 'linux', label: 'Linux', path: 'logos/linux-tux' }),
]

/** Design / collaboration / auth (common on job posts) */
const TOOLS_ICONS = [
  option({ id: 'figma', label: 'Figma', path: 'logos/figma' }),
  option({ id: 'git', label: 'Git', path: 'logos/git-icon' }),
  option({ id: 'github', label: 'GitHub', path: 'logos/github-icon' }),
  option({ id: 'jira', label: 'Jira', path: 'logos/jira' }),
  option({ id: 'confluence', label: 'Confluence', path: 'logos/confluence' }),
  option({ id: 'auth0', label: 'Auth0', path: 'logos/auth0-icon' }),
]

export const JOB_ICON_GROUPS = [
  {
    id: 'expertise',
    label: 'Our Expertise (Home platforms)',
    icons: EXPERTISE_ICONS,
  },
  {
    id: 'project-extra',
    label: 'More Bladefin / Microsoft stack',
    icons: EXTRA_PROJECT_ICONS,
  },
  {
    id: 'frontend',
    label: 'Frontend & UI jobs',
    icons: FRONTEND_ICONS,
  },
  {
    id: 'backend',
    label: 'Backend & API jobs',
    icons: BACKEND_ICONS,
  },
  {
    id: 'mobile',
    label: 'Mobile jobs',
    icons: MOBILE_ICONS,
  },
  {
    id: 'data-stores',
    label: 'Databases & messaging jobs',
    icons: DATA_STORE_ICONS,
  },
  {
    id: 'qa',
    label: 'QA & testing jobs',
    icons: QA_ICONS,
  },
  {
    id: 'devops',
    label: 'DevOps, SRE & cloud jobs',
    icons: DEVOPS_ICONS,
  },
  {
    id: 'tools',
    label: 'Design, Git & collaboration',
    icons: TOOLS_ICONS,
  },
]

export const JOB_ICON_OPTIONS = JOB_ICON_GROUPS.flatMap((group) => group.icons)

function normalizeIconSrc(src) {
  if (!src) return ''
  try {
    if (src.startsWith('/')) return src
    const url = new URL(src, 'https://api.iconify.design')
    return url.pathname.replace(/\.svg$/i, '').replace(/^\//, '')
  } catch {
    return String(src)
  }
}

export function findJobIconBySrc(src) {
  if (!src) return null
  const exact = JOB_ICON_OPTIONS.find((item) => item.src === src)
  if (exact) return exact

  const normalized = normalizeIconSrc(src)
  return (
    JOB_ICON_OPTIONS.find((item) => normalizeIconSrc(item.src) === normalized) ||
    null
  )
}

/**
 * Resolve a stored job logo (Iconify URL, icon id, or local path)
 * for AppIcon / <img> rendering — avoids broken CDN <img> hotlinks.
 */
export function resolveJobLogoDisplay(src) {
  if (!src) return null

  const known = findJobIconBySrc(src)
  if (known?.icon) {
    return { kind: 'iconify', icon: known.icon, color: known.color || null, label: known.label }
  }
  if (known?.src?.startsWith('/')) {
    return { kind: 'img', src: known.src, label: known.label }
  }

  if (src.startsWith('/') || src.startsWith('data:')) {
    return { kind: 'img', src, label: null }
  }

  if (/^[a-z0-9-]+:[a-z0-9-]+/i.test(src) && !src.includes('://')) {
    return { kind: 'iconify', icon: src, color: null, label: null }
  }

  try {
    const url = new URL(src)
    if (url.hostname.includes('iconify.design')) {
      const path = url.pathname.replace(/^\//, '').replace(/\.svg$/i, '')
      if (path.includes('/')) {
        return {
          kind: 'iconify',
          icon: path.replace('/', ':'),
          color: url.searchParams.get('color'),
          label: null,
        }
      }
    }
  } catch {
    /* fall through */
  }

  return { kind: 'img', src, label: null }
}
