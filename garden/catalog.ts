/** A single mapping for permanent routes, shelf order, exhibit keys and reading order.
 * Do not reorder the model slots without updating the corresponding maquette. */
export const projects = [
  ['Haven', 'haven', 'Haven', 2026, 'A bird that signals a change in indoor air', 'haven'],
  ['Crease', 'crease', 'Crease', 2026, 'Folding notes to connect two ideas', 'crease'],
  ['ALAN', 'alan', 'ALAN', 2026, 'Artificial light at night and its ecological effects', 'alan'],
  ['MAS', 'mas', 'When AI Advisors Disagree', 2026, 'How incentives shape a negotiation', 'research'],
  [
    'Museum',
    'museum-reorganization',
    'Museum Reorganization',
    2023,
    'Gallery layouts, walking distance and sightlines',
    'research',
  ],
  [
    'Mycelium',
    'mycelium-living-facade',
    'Mycelium Living Facade',
    2025,
    'Living materials · Los Angeles',
    'archive',
  ],
  [
    'Biochar',
    'biochar-metabolism',
    'Biochar Metabolism',
    2022,
    'Adaptive reuse · New York City',
    'archive',
  ],
  [
    'Proxy',
    'proxy-landscape',
    'The Proxy Landscape',
    2022,
    'Landscape research · Jamaica Bay, New York',
    'archive',
  ],
  [
    'Lens',
    'lens-on-the-move',
    'Lens on the Move',
    2024,
    'Mobile dwelling · Microhome competition',
    'archive',
  ],
  [
    'Conflict',
    'conflict-light-dark',
    'Conflict in Light and Dark',
    2023,
    'Film institution · Leimert Park, Los Angeles',
    'archive',
  ],
  [
    'Intertwined',
    'future-truck-stop',
    'Intertwined Energy and Human Activities',
    2023,
    'Energy infrastructure · Electric truck stop',
    'archive',
  ],
  [
    'Hope',
    'hope-in-gap',
    'Hope in Gap',
    2020,
    'Supportive housing · Lincoln Heights, Los Angeles',
    'archive',
  ],
  [
    'Analytics',
    'maas-profit-analyzer',
    'MaaS Ecosystem Profit Analyzer',
    2026,
    'Tracing inference bills to supplier margins',
    'pages',
  ],
] as const
export type Project = (typeof projects)[number]
export type Key = Project[0]
export const bySlug = (slug: string) => projects.find((item) => item[1] === slug)
export const route = (key: Key) => '/work/' + projects.find((item) => item[0] === key)![1]
export const groups = [
  projects.slice(0, 2),
  [...projects.slice(2, 5), projects[12]],
  projects.slice(5, 12),
]
export const pages = groups.map((members) => members.map((p) => p[0]))
export const sections = [
  { id: 'physical', label: 'Physical AI', items: groups[0] },
  { id: 'digital', label: 'Digital & Data Products', items: groups[1] },
  { id: 'architecture', label: 'Student architecture', items: groups[2] },
]
export const exhibits = groups.flat()
