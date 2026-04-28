/** Each palette entry: icon foreground color + soft background tint */
export type CategoryColorEntry = {
  id: string;
  color: string;
  bg: string;
  label: string;
};

export const CATEGORY_COLORS: CategoryColorEntry[] = [
  { id: "indigo",    color: "#465E90", bg: "#EFF4FF", label: "Indigo"    },
  { id: "sky",       color: "#0EA5E9", bg: "#E0F5FF", label: "Sky"       },
  { id: "teal",      color: "#0D9488", bg: "#CCFBF1", label: "Teal"      },
  { id: "emerald",   color: "#059669", bg: "#D1FAE5", label: "Emerald"   },
  { id: "lime",      color: "#65A30D", bg: "#ECFCCB", label: "Lime"      },
  { id: "amber",     color: "#D97706", bg: "#FEF3C7", label: "Amber"     },
  { id: "orange",    color: "#EA580C", bg: "#FFEDD5", label: "Orange"    },
  { id: "rose",      color: "#E11D48", bg: "#FFE4E6", label: "Rose"      },
  { id: "pink",      color: "#DB2777", bg: "#FCE7F3", label: "Pink"      },
  { id: "fuchsia",   color: "#A21CAF", bg: "#FAE8FF", label: "Fuchsia"   },
  { id: "violet",    color: "#7C3AED", bg: "#EDE9FE", label: "Violet"    },
  { id: "purple",    color: "#9333EA", bg: "#F3E8FF", label: "Purple"    },
  { id: "blue",      color: "#2563EB", bg: "#DBEAFE", label: "Blue"      },
  { id: "cyan",      color: "#0891B2", bg: "#CFFAFE", label: "Cyan"      },
  { id: "green",     color: "#16A34A", bg: "#DCFCE7", label: "Green"     },
  { id: "yellow",    color: "#CA8A04", bg: "#FEF9C3", label: "Yellow"    },
  { id: "red",       color: "#DC2626", bg: "#FEE2E2", label: "Red"       },
  { id: "slate",     color: "#475569", bg: "#F1F5F9", label: "Slate"     },
  { id: "zinc",      color: "#52525B", bg: "#F4F4F5", label: "Zinc"      },
  { id: "stone",     color: "#78716C", bg: "#F5F5F4", label: "Stone"     },
  { id: "coral",     color: "#F4511E", bg: "#FEECE8", label: "Coral"     },
  { id: "gold",      color: "#B45309", bg: "#FEF3C7", label: "Gold"      },
  { id: "mint",      color: "#0F766E", bg: "#CCFBF1", label: "Mint"      },
  { id: "navy",      color: "#1E3A5F", bg: "#DBEAFE", label: "Navy"      },
];

export function getColorEntry(colorId: string): CategoryColorEntry {
  return CATEGORY_COLORS.find((c) => c.id === colorId) ?? CATEGORY_COLORS[0];
}
