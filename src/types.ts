// Shared types and global registries. Every source file is a plain script (no import/export);
// tools/pack.cjs concatenates the compiled files in tsconfig.json "files" order.

type Continent = 'asia' | 'europe' | 'africa' | 'americas' | 'oceania';

type GovSystem = 'presidential' | 'semi-presidential' | 'parliamentary' | 'directorial' | 'constitutional-monarchy'
  | 'absolute-monarchy' | 'federal-monarchy' | 'elective-theocracy' | 'islamic-republic' | 'theocracy' | 'one-party'
  | 'military' | 'transitional';
type Office = 'president' | 'state-president' | 'presidency' | 'king' | 'queen' | 'emperor' | 'british-monarch'
  | 'emir' | 'sultan' | 'grand-duke' | 'prince' | 'co-princes' | 'captains-regent' | 'pope' | 'federal-council'
  | 'supreme-leader' | 'chairman' | 'prime-minister' | 'chancellor' | 'premier';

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
  /** City-proper population (not the metro area) of the capital / second city; secondPop is 0 when there is no second city. */
  capitalPop: number;
  secondPop: number;
  /** System of government, head of state, and head of government when it is a different office ('' if not). */
  gov: GovSystem;
  head: Office;
  leader: Office | '';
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
  /** Inner SVG markup (no outer <svg> element). Any id must be prefixed with "f-<id>-". Empty when img is set. */
  body: string;
  /** Raster flag as a data:image/png URI (flags with detailed emblems, src/flags/images.ts). */
  img?: string;
}

const COUNTRIES: Country[] = [];
/** Texts of a country in a language other than Korean and English (filled by src/data/ja_*.ts, zh_*.ts). */
interface CountryText { name: string; capital: string; second: string; intro: [string, string, string]; }
const COUNTRY_TEXT: { ja: Record<string, CountryText>; zh: Record<string, CountryText> } = { ja: {}, zh: {} };
const FLAGS: Record<string, FlagDef> = {};
