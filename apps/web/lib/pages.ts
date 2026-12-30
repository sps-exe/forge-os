import {
  Calendar,
  ChartNoAxesColumn,
  GitPullRequest,
  Hammer,
  Layers,
  Settings,
  Trophy,
} from 'lucide-react'

/** Every page has its own colour. The open tab in the menu has the same one. */
export const PAGES = [
  {
    href: '/today',
    label: 'Today',
    words: 'tasks problem dashboard streak',
    icon: Hammer,
    color: 'bg-straw text-ink',
  },
  {
    href: '/cards',
    label: 'Cards',
    words: 'revision review remember memory',
    icon: Layers,
    color: 'bg-flame text-ink',
  },
  {
    href: '/goals',
    label: 'Goals',
    words: 'quests badges achievements level points xp',
    icon: Trophy,
    color: 'bg-red text-chalk',
  },
  {
    href: '/progress',
    label: 'Progress',
    words: 'topics calendar leetcode codeforces github rating',
    icon: ChartNoAxesColumn,
    color: 'bg-sky text-ink',
  },
  {
    href: '/contests',
    label: 'Contests',
    words: 'rounds calendar leetcode codeforces',
    icon: Calendar,
    color: 'bg-blue text-chalk',
  },
  {
    href: '/open-source',
    label: 'Open source',
    words: 'github issues help repositories',
    icon: GitPullRequest,
    color: 'bg-deep text-chalk',
  },
] as const

export const SETTINGS = {
  href: '/settings',
  label: 'Settings',
  words: 'profile name interview date time zone sites account sign out',
  icon: Settings,
  color: 'bg-sky text-ink',
} as const
