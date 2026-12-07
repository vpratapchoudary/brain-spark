export const AVATARS = [
  { id: "sparkles", minLevel: 1, gradient: "from-sun to-amber-500" },
  { id: "rocket", minLevel: 2, gradient: "from-skyblock to-indigo-600" },
  { id: "atom", minLevel: 3, gradient: "from-emeraldblock to-teal-600" },
  { id: "compass", minLevel: 5, gradient: "from-amber-500 to-orange-600" },
  { id: "brain", minLevel: 7, gradient: "from-berry to-purple-600" },
  { id: "supernova", minLevel: 9, gradient: "from-amber-400 via-orange-500 to-rose-600" },
  { id: "orbit", minLevel: 11, gradient: "from-cyan-500 to-blue-700" },
  { id: "zap", minLevel: 13, gradient: "from-yellow-400 to-amber-600" },
  { id: "flame", minLevel: 15, gradient: "from-orange-500 to-red-600" },
  { id: "globe", minLevel: 17, gradient: "from-emerald-500 to-cyan-700" },
  { id: "gem", minLevel: 19, gradient: "from-fuchsia-500 to-indigo-700" },
  { id: "galactic_crest", minLevel: 20, gradient: "from-indigo-600 via-purple-600 to-amber-500" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

export const BADGES = [
  { id: "first_quiz", color: "from-amber-400 to-sun" },
  { id: "perfect_score", color: "from-yellow-400 to-amber-600" },
  { id: "streak_3", color: "from-orange-400 to-red-500" },
  { id: "streak_5", color: "from-amber-400 to-orange-600" },
  { id: "streak_8", color: "from-yellow-300 to-orange-500" },
  { id: "speed_demon", color: "from-sky-400 to-blue-600" },
  { id: "speed_legend", color: "from-cyan-400 to-indigo-600" },
  { id: "scholar_5", color: "from-emerald-400 to-teal-600" },
  { id: "scholar_10", color: "from-indigo-400 to-purple-600" },
  { id: "scholar_25", color: "from-violet-500 to-fuchsia-600" },
  { id: "hard_mode", color: "from-pink-500 to-rose-600" },
  { id: "hard_perfect", color: "from-rose-500 to-amber-500" },
  { id: "marathon_12", color: "from-teal-500 to-emerald-700" },
  { id: "photo_scanner", color: "from-sky-500 to-cyan-600" },
  { id: "star_collector_25", color: "from-amber-300 to-yellow-500" },
  { id: "star_collector_100", color: "from-yellow-400 to-orange-500" },
  { id: "topic_explorer_3", color: "from-lime-500 to-emerald-600" },
  { id: "topic_explorer_8", color: "from-blue-500 to-indigo-600" },
  { id: "level_10", color: "from-purple-500 to-indigo-700" },
  { id: "level_20", color: "from-amber-400 via-purple-600 to-indigo-700" },
] as const;

export type BadgeId = (typeof BADGES)[number]["id"];
