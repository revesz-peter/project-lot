import dynamic from "next/dynamic"

// The map carries district and county outlines. Most visits never open it.
export const preloadArea = () =>
  import("./area-explorer").then((m) => m.AreaExplorer)
export const AreaExplorer = dynamic(preloadArea)
