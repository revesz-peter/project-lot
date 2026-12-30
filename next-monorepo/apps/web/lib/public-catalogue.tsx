"use client"
import { createContext, useContext } from "react"
import type { Catalogue } from "./publication"
export const PublicCatalogue = createContext<Catalogue | null>(null)
export function useCatalogue() {
  return useContext(PublicCatalogue)
}
