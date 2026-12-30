import { askGitHub } from './sites'

/** Well-known projects that label easy issues for newcomers. */
const REPOS = {
  TypeScript: [
    'microsoft/vscode',
    'excalidraw/excalidraw',
    'mui/material-ui',
    'grafana/grafana',
    'storybookjs/storybook',
    'angular/components',
  ],
  Python: [
    'apache/airflow',
    'mne-tools/mne-python',
    'dask/dask',
    'sphinx-doc/sphinx',
    'python-poetry/poetry',
    'sympy/sympy',
  ],
  Go: [
    'argoproj/argo-cd',
    'hashicorp/vault',
    'open-telemetry/opentelemetry-collector-contrib',
    'grafana/k6',
    'grafana/loki',
    'prometheus/prometheus',
  ],
  Rust: [
    'rust-lang/rust',
    'rust-lang/rust-clippy',
    'rust-lang/rust-analyzer',
    'helix-editor/helix',
    'tokio-rs/tokio',
    'bevyengine/bevy',
  ],
} as const
export type Language = keyof typeof REPOS
export const LANGUAGES = Object.keys(REPOS) as Language[]

export interface Issue {
  id: number
  repo: string
  stars: number | null
  title: string
  url: string
  labels: string[]
  comments: number
  openedOn: string
}

export const searchUrl = (language: Language) =>
  `https://github.com/search?${new URLSearchParams({
    q: `label:"good first issue" is:issue is:open no:assignee language:${language}`,
    type: 'issues',
  })}`

/** Open issues that are marked as good for a first try, and that nobody has taken yet. */
export async function goodFirstIssues(language: Language): Promise<Issue[]> {
  const repos = REPOS[language].map((repo) => `repo:${repo}`).join(' ')
  const search = (q: string) => new URLSearchParams({ q, per_page: '50' })
  type Row = {
    id: number
    title: string
    html_url: string
    repository_url: string
    labels: { name: string }[]
    comments: number
    created_at: string
  }
  const [issues, stars] = await Promise.all([
    askGitHub<{ items: Row[] }>(
      `search/issues?${search(`${repos} label:"good first issue","E-easy","Easy","good-first-issue" is:issue is:open no:assignee`)}&sort=updated`,
    ),
    askGitHub<{ items: { full_name: string; stargazers_count: number }[] }>(
      `search/repositories?${search(repos)}`,
    ).catch(() => null),
  ])
  const perRepo = new Map<string, number>()
  return issues.items
    .map((row) => ({ ...row, repo: row.repository_url.split('/repos/')[1]! }))
    .filter(({ repo }) => {
      // One busy project would otherwise fill the whole list.
      perRepo.set(repo, (perRepo.get(repo) ?? 0) + 1)
      return perRepo.get(repo)! <= 3
    })
    .slice(0, 10)
    .map((row) => ({
      id: row.id,
      repo: row.repo,
      stars: stars?.items.find((r) => r.full_name === row.repo)?.stargazers_count ?? null,
      title: row.title,
      url: row.html_url,
      labels: row.labels.map((l) => l.name).slice(0, 3),
      comments: row.comments,
      openedOn: row.created_at.slice(0, 10),
    }))
}
