export interface LatestRef {
  n: number
  version: string
  kind: string
  title: string
  at: number
}

export interface Project {
  slug: string
  name: string
  tagline: string
  link: string
  category: string
  owner: string
  realmPath: string
  created: number
  releases: number
  followers: number
  reactions: number
  tips: number
  streak: number
  bestStreak: number
  lastShipped: number
  latest: LatestRef | null
}

export type ReactionKind = 'rocket' | 'fire' | 'clap' | 'heart' | 'eyes'

export interface Release {
  slug: string
  projectName: string
  category: string
  n: number
  version: string
  kind: string
  title: string
  notes: string
  link: string
  author: string
  realmPath: string
  at: number
  height: number
  reactions: Record<ReactionKind, number>
  mine: ReactionKind[]
  tips: number
}

export interface RoadmapItem {
  id: number
  title: string
  created: number
  done: boolean
  shippedIn: number
  doneAt: number
}

export interface Heat {
  firstDay: number
  counts: number[]
}

export interface Stats {
  projects: number
  releases: number
  builders: number
  reactions: number
  tips: number
  releasesThisWeek: number
  heat: Heat
}

export interface Achievement {
  id: string
  emoji: string
  name: string
  desc: string
}

export interface Meta {
  realm: string
  categories: string[]
  kinds: string[]
  reactions: ReactionKind[]
  achievements: Achievement[]
  repo: string
}

export interface ProjectDetail {
  project: Project
  maintainers: string[]
  roadmap: RoadmapItem[]
  heat: Heat
  following: boolean
  canPost: boolean
}

export interface Builder {
  address: string
  joined: number
  shipped: number
  reactions: number
  received: number
  given: number
  bestStreak: number
  achievements: string[]
  projects: Project[]
  following: string[]
}

export interface Page<T> {
  total?: number
  items: T[]
}
