// Shared types and global registries. Every source file is a plain script (no import/export);
// tools/pack.cjs concatenates the compiled files in tsconfig.json "files" order.

type Continent = 'asia' | 'europe' | 'africa' | 'americas' | 'oceania';

interface Country {
  /** ISO 3166-1 alpha-2, lowercase (e.g. "kr"). */
  id: string;
  nameKo: string;
  nameEn: string;
  capitalKo: string;
  capitalEn: string;
  /** Second city; empty string when the country has none (city-states). */
  secondKo: string;
  secondEn: string;
  continent: Continent;
  /** Estimated population for 2026 (persons). */
  population: number;
  /** Estimated GDP per capita for 2026, nominal US dollars. */
  gdpPerCapita: number;
  /** Three short sentences, written originally for this app. */
  introKo: [string, string, string];
  introEn: [string, string, string];
}

interface FlagDef {
  /** SVG viewBox width and height (the flag's official proportion, e.g. 900 x 600 for 3:2). */
  w: number;
  h: number;
  /** Inner SVG markup (no outer <svg> element). Any id must be prefixed with "f-<id>-". */
  body: string;
}

const COUNTRIES: Country[] = [];
const FLAGS: Record<string, FlagDef> = {};
