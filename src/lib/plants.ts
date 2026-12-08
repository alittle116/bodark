export type PlantType = {
  id: string;
  name: string;
  indoorStartDays: number | null;
  directSowDays: number | null;
  directSowTempF: number | null;
  transplantDays: number | null;
  transplantTempF: number | null;
  successionIntervalDays: number | null;
  successionCount: number | null;
  notes: string | null;
  // Seed packet details (general guidelines, all optional so older saved data still loads)
  season?: string | null;
  frostTolerance?: string | null;
  daysToMaturity?: string | null;
  plantSpacing?: string | null;
  rowSpacing?: string | null;
  seedDepth?: string | null;
  sun?: string | null;
  soilPh?: string | null;
  family?: string | null;
  water?: string | null;
};

export type PlantSeed = Omit<PlantType, 'id'>;
export const PLANT_SEED_VERSION = 5;

// Timing data carried over from the original app. Offsets are days from average last frost.
export const PLANT_SEED_DATA: PlantSeed[] = [
  { name: 'Tomatoes',       indoorStartDays: -56, directSowDays: null, directSowTempF: null, transplantDays: 14,  transplantTempF: 60,  successionIntervalDays: null, successionCount: null, notes: "Harden off seedlings for 7–10 days before transplanting. Wait for consistent nighttime temps above 50°F." },
  { name: 'Peppers',        indoorStartDays: -70, directSowDays: null, directSowTempF: null, transplantDays: 14,  transplantTempF: 65,  successionIntervalDays: null, successionCount: null, notes: "Slowest to germinate — keep soil at 80–85°F for best germination. Harden off for 10–14 days. Very sensitive to cold soil; don't rush transplant date." },
  { name: 'Cucumbers',      indoorStartDays: null, directSowDays: 14,  directSowTempF: 60,  transplantDays: null, transplantTempF: null, successionIntervalDays: 21,   successionCount: 2,   notes: "Direct sow only to avoid root disturbance. Plant in hills of 2–3 seeds. Cold soil causes poor germination and stunted early growth." },
  { name: 'Squash',         indoorStartDays: null, directSowDays: 14,  directSowTempF: 60,  transplantDays: null, transplantTempF: null, successionIntervalDays: null, successionCount: null, notes: "Direct sow only. Plant in hills. Watch for squash vine borer after midsummer — earlier planting helps avoid peak moth activity." },
  { name: 'Beans',          indoorStartDays: null, directSowDays: 14,  directSowTempF: 60,  transplantDays: null, transplantTempF: null, successionIntervalDays: 14,   successionCount: 3,   notes: "Do not sow in cold wet soil — seeds will rot. Succession planting extends harvest window significantly. Inoculate with rhizobium if beans are new to the bed." },
  { name: 'Cabbage',        indoorStartDays: -56, directSowDays: null, directSowTempF: null, transplantDays: -14, transplantTempF: 45,  successionIntervalDays: null, successionCount: null, notes: "Cold-hardy — can tolerate light frost after hardening. Transplanting before last frost is intentional. Watch for cabbage worm and use row cover early." },
  { name: 'Broccoli',       indoorStartDays: -56, directSowDays: null, directSowTempF: null, transplantDays: -14, transplantTempF: 45,  successionIntervalDays: null, successionCount: null, notes: "Same timing as cabbage. Heads mature best in cool weather — late spring heat can cause premature bolting. Consider a fall planting as well." },
  { name: 'Kale',           indoorStartDays: -42, directSowDays: -14,  directSowTempF: 45,  transplantDays: -14, transplantTempF: 45,  successionIntervalDays: null, successionCount: null, notes: "Can direct sow or transplant — both work well. Frost actually improves flavor by converting starches to sugars. Excellent candidate for fall succession." },
  { name: 'Winter Squash',  indoorStartDays: null, directSowDays: 14,  directSowTempF: 65,  transplantDays: null, transplantTempF: null, successionIntervalDays: null, successionCount: null, notes: "Needs longest growing season of all squash — confirm days-to-maturity fits your frost window. Cure harvested squash at 80–85°F for 10–14 days to extend storage life." },
  { name: 'Carrots',        indoorStartDays: null, directSowDays: -14,  directSowTempF: 45,  transplantDays: null, transplantTempF: null, successionIntervalDays: 21,   successionCount: 3,   notes: "Sow shallowly — seeds need light to germinate. Clay soil can cause forking; amend bed deeply before sowing. Keep surface moist until germination which can take 14–21 days." },
  { name: 'Beets',          indoorStartDays: null, directSowDays: -7,   directSowTempF: 45,  transplantDays: null, transplantTempF: null, successionIntervalDays: 21,   successionCount: 3,   notes: "Each seed is actually a cluster — thin to 3–4 inches after germination. Both roots and greens are edible. Tolerates light frost well." },
  { name: 'Sweet Potatoes', indoorStartDays: null, directSowDays: null, directSowTempF: null, transplantDays: 21,  transplantTempF: 65,  successionIntervalDays: null, successionCount: null, notes: "Started from purchased slips. Soil temp is critical — planting in cold soil stunts growth significantly. Needs 90–120 days of warm weather; confirm your season length before committing a bed." },
  { name: 'Pole Beans',     indoorStartDays: null, directSowDays: 14,  directSowTempF: 60,  transplantDays: null, transplantTempF: null, successionIntervalDays: 21,   successionCount: 2,   notes: "Install trellis or support before sowing to avoid disturbing roots later. Same soil temp sensitivity as bush beans. Inoculate with rhizobium if beans are new to the bed." },
  { name: 'Spinach',        indoorStartDays: null, directSowDays: -28, directSowTempF: 40,  transplantDays: null, transplantTempF: null, successionIntervalDays: 21,   successionCount: 3,   notes: "Bolts quickly in heat — spring window is short. Fall planting (anchored to first fall frost) is often more productive. Keep soil consistently moist; clay retains moisture well for this crop." },
  { name: 'Lettuce',        indoorStartDays: -28,  directSowDays: -14, directSowTempF: 40,  transplantDays: -7,   transplantTempF: 45,  successionIntervalDays: 14,   successionCount: 4,   notes: "Can direct sow or start indoors. Succession planting is essential for continuous harvest. Shade or row cover extends season in summer heat. Loose-leaf varieties more bolt-resistant than head types." },
  { name: 'Escarole',       indoorStartDays: -28,  directSowDays: -14, directSowTempF: 40,  transplantDays: -7,   transplantTempF: 45,  successionIntervalDays: null, successionCount: null, notes: "More heat and cold tolerant than lettuce — better candidate for late-season growing. Flavor improves after light frost. Blanch heads by tying outer leaves over center 1–2 weeks before harvest to reduce bitterness." },
  { name: 'Dill',           indoorStartDays: null, directSowDays: -7,  directSowTempF: 50,  transplantDays: null, transplantTempF: null, successionIntervalDays: 21,   successionCount: 3,   notes: "Do not start indoors — taproot makes transplanting unreliable. Direct sow only. Self-seeds prolifically if allowed to flower; useful for attracting beneficial insects. Keep away from fennel but plant near tomatoes and brassicas." },
  { name: 'Basil',          indoorStartDays: -42,  directSowDays: 14,  directSowTempF: 65,  transplantDays: 14,   transplantTempF: 65,  successionIntervalDays: 21,   successionCount: 2,   notes: "Very cold-sensitive — even a light frost will kill it. Do not rush transplant date. Pinch flowers regularly to extend harvest. Plant near tomatoes as a companion. Start indoors for earliest harvest." },
];

type PacketInfo = Pick<
  PlantType,
  'season' | 'frostTolerance' | 'daysToMaturity' | 'plantSpacing' | 'rowSpacing' | 'seedDepth' | 'sun' | 'soilPh' | 'family' | 'water'
>;

// General guidelines, not variety specific. Filled in only where a plant has no value yet,
// so anything edited in the app is never overwritten.
export const PACKET_INFO: Record<string, PacketInfo> = {
  Tomatoes: { season: 'Warm season', frostTolerance: 'Tender', daysToMaturity: '60 to 85 days from transplant', plantSpacing: '18 to 24 in', rowSpacing: '36 in', seedDepth: '1/4 in', sun: 'Full sun', soilPh: '6.2 to 6.8', family: 'Nightshade', water: '1 to 2 in per week' },
  Peppers: { season: 'Warm season', frostTolerance: 'Tender', daysToMaturity: '60 to 90 days from transplant', plantSpacing: '18 in', rowSpacing: '24 to 30 in', seedDepth: '1/4 in', sun: 'Full sun', soilPh: '6.0 to 6.8', family: 'Nightshade', water: '1 in per week' },
  Cucumbers: { season: 'Warm season', frostTolerance: 'Tender', daysToMaturity: '50 to 70 days', plantSpacing: '12 in on a trellis', rowSpacing: '36 in', seedDepth: '1 in', sun: 'Full sun', soilPh: '6.0 to 7.0', family: 'Gourd', water: '1 to 2 in per week' },
  Squash: { season: 'Warm season', frostTolerance: 'Tender', daysToMaturity: '45 to 60 days', plantSpacing: '24 to 36 in', rowSpacing: '48 in', seedDepth: '1 in', sun: 'Full sun', soilPh: '6.0 to 6.8', family: 'Gourd', water: '1 to 2 in per week' },
  Beans: { season: 'Warm season', frostTolerance: 'Tender', daysToMaturity: '50 to 60 days', plantSpacing: '3 to 4 in', rowSpacing: '18 to 24 in', seedDepth: '1 in', sun: 'Full sun', soilPh: '6.0 to 7.0', family: 'Legume', water: '1 in per week' },
  Cabbage: { season: 'Cool season', frostTolerance: 'Hardy', daysToMaturity: '70 to 100 days from transplant', plantSpacing: '12 to 18 in', rowSpacing: '24 to 36 in', seedDepth: '1/4 in', sun: 'Full sun', soilPh: '6.0 to 7.5', family: 'Brassica', water: '1 to 1.5 in per week' },
  Broccoli: { season: 'Cool season', frostTolerance: 'Hardy', daysToMaturity: '55 to 80 days from transplant', plantSpacing: '12 to 18 in', rowSpacing: '24 to 36 in', seedDepth: '1/4 in', sun: 'Full sun', soilPh: '6.0 to 7.0', family: 'Brassica', water: '1 to 1.5 in per week' },
  Kale: { season: 'Cool season', frostTolerance: 'Hardy', daysToMaturity: '50 to 65 days', plantSpacing: '12 to 18 in', rowSpacing: '18 to 24 in', seedDepth: '1/4 in', sun: 'Full sun to part shade', soilPh: '6.0 to 7.5', family: 'Brassica', water: '1 in per week' },
  'Winter Squash': { season: 'Warm season', frostTolerance: 'Tender', daysToMaturity: '85 to 110 days', plantSpacing: '36 in', rowSpacing: '60 in', seedDepth: '1 in', sun: 'Full sun', soilPh: '6.0 to 6.8', family: 'Gourd', water: '1 to 2 in per week' },
  Onions: { season: 'Cool season', frostTolerance: 'Hardy', daysToMaturity: '100 to 120 days', plantSpacing: '4 in', rowSpacing: '12 to 18 in', seedDepth: '1/4 in', sun: 'Full sun', soilPh: '6.0 to 7.0', family: 'Allium', water: '1 in per week' },
  Garlic: { season: 'Fall planted', frostTolerance: 'Hardy', daysToMaturity: '8 to 9 months', plantSpacing: '6 in', rowSpacing: '12 in', seedDepth: '2 in', sun: 'Full sun', soilPh: '6.0 to 7.0', family: 'Allium', water: '1 in per week' },
  Carrots: { season: 'Cool season', frostTolerance: 'Half-hardy', daysToMaturity: '60 to 80 days', plantSpacing: '2 to 3 in', rowSpacing: '12 to 18 in', seedDepth: '1/4 in', sun: 'Full sun', soilPh: '6.0 to 6.8', family: 'Umbellifer', water: '1 in per week' },
  Beets: { season: 'Cool season', frostTolerance: 'Half-hardy', daysToMaturity: '50 to 65 days', plantSpacing: '3 to 4 in', rowSpacing: '12 to 18 in', seedDepth: '1/2 in', sun: 'Full sun', soilPh: '6.0 to 7.0', family: 'Amaranth', water: '1 in per week' },
  'Sweet Potatoes': { season: 'Warm season', frostTolerance: 'Tender', daysToMaturity: '90 to 120 days from slips', plantSpacing: '12 to 18 in', rowSpacing: '36 in', seedDepth: 'Set slips 4 in deep', sun: 'Full sun', soilPh: '5.5 to 6.5', family: 'Morning glory', water: '1 in per week' },
  'Pole Beans': { season: 'Warm season', frostTolerance: 'Tender', daysToMaturity: '60 to 75 days', plantSpacing: '4 to 6 in', rowSpacing: '30 to 36 in', seedDepth: '1 in', sun: 'Full sun', soilPh: '6.0 to 7.0', family: 'Legume', water: '1 in per week' },
  Spinach: { season: 'Cool season', frostTolerance: 'Hardy', daysToMaturity: '40 to 50 days', plantSpacing: '3 to 4 in', rowSpacing: '12 in', seedDepth: '1/2 in', sun: 'Full sun to part shade', soilPh: '6.5 to 7.5', family: 'Amaranth', water: '1 in per week' },
  Lettuce: { season: 'Cool season', frostTolerance: 'Half-hardy', daysToMaturity: '30 to 60 days', plantSpacing: '6 to 10 in', rowSpacing: '12 in', seedDepth: '1/8 in', sun: 'Full sun to part shade', soilPh: '6.0 to 7.0', family: 'Aster', water: '1 in per week' },
  Escarole: { season: 'Cool season', frostTolerance: 'Half-hardy', daysToMaturity: '45 to 85 days', plantSpacing: '10 to 12 in', rowSpacing: '18 in', seedDepth: '1/4 in', sun: 'Full sun to part shade', soilPh: '6.0 to 7.0', family: 'Aster', water: '1 in per week' },
  Dill: { season: 'Cool season', frostTolerance: 'Half-hardy', daysToMaturity: '40 to 60 days', plantSpacing: '8 to 12 in', rowSpacing: '18 in', seedDepth: '1/4 in', sun: 'Full sun', soilPh: '5.5 to 6.5', family: 'Umbellifer', water: '1 in per week' },
  Basil: { season: 'Warm season', frostTolerance: 'Tender', daysToMaturity: '50 to 75 days', plantSpacing: '10 to 12 in', rowSpacing: '18 in', seedDepth: '1/4 in', sun: 'Full sun', soilPh: '6.0 to 7.0', family: 'Mint', water: '1 in per week' },
};

const byName = (name: string) => PLANT_SEED_DATA.find((s) => s.name === name)!;
const defaultsFor = (id: string, name: string): PlantType => ({ id, ...byName(name), ...PACKET_INFO[name] });

export const DEFAULT_PLANT_TYPES: PlantType[] = [
  defaultsFor('default-tomatoes', 'Tomatoes'),
  defaultsFor('default-peppers', 'Peppers'),
  defaultsFor('default-cucumbers', 'Cucumbers'),
  defaultsFor('default-squash', 'Squash'),
  defaultsFor('default-beans', 'Beans'),
  defaultsFor('default-cabbage', 'Cabbage'),
  defaultsFor('default-broccoli', 'Broccoli'),
  defaultsFor('default-kale', 'Kale'),
  defaultsFor('default-winter-squash', 'Winter Squash'),
  { id: 'default-onions', name: 'Onions', indoorStartDays: -56, directSowDays: -28, directSowTempF: 45, transplantDays: -14, transplantTempF: null, successionIntervalDays: null, successionCount: null, notes: null, ...PACKET_INFO.Onions },
  { id: 'default-garlic', name: 'Garlic', indoorStartDays: null, directSowDays: null, directSowTempF: null, transplantDays: null, transplantTempF: null, successionIntervalDays: null, successionCount: null, notes: null, ...PACKET_INFO.Garlic },
  defaultsFor('default-carrots', 'Carrots'),
  defaultsFor('default-beets', 'Beets'),
  defaultsFor('default-sweet-potatoes', 'Sweet Potatoes'),
  defaultsFor('default-pole-beans', 'Pole Beans'),
];

const EMPTY: Omit<PlantType, 'id' | 'name'> = {
  indoorStartDays: null,
  directSowDays: null,
  directSowTempF: null,
  transplantDays: null,
  transplantTempF: null,
  successionIntervalDays: null,
  successionCount: null,
  notes: null,
};

export function normalizePlant(raw: Partial<PlantType> & { id: string; name: string }): PlantType {
  return { ...EMPTY, ...raw };
}

const PACKET_KEYS = Object.keys(PACKET_INFO.Tomatoes) as (keyof PacketInfo)[];

/**
 * Seed v5: add packet details where a plant has none, and add any missing seed plants.
 * Existing timing values and notes are left alone.
 */
export function applyPlantSeed(plants: PlantType[]): PlantType[] {
  const out = [...plants];
  for (const seed of PLANT_SEED_DATA) {
    if (!out.some((p) => p.name.toLowerCase() === seed.name.toLowerCase())) {
      out.push({ id: crypto.randomUUID(), ...seed, ...PACKET_INFO[seed.name] });
    }
  }
  return out.map((plant) => {
    const info = PACKET_INFO[plant.name];
    if (!info) return plant;
    const merged = { ...plant };
    for (const key of PACKET_KEYS) if (merged[key] == null) merged[key] = info[key];
    return merged;
  });
}

export function describePlant(p: PlantType): string {
  return [p.season ? `${p.season} annual` : null, p.frostTolerance].filter(Boolean).join(' · ');
}
