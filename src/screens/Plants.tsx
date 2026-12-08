import { FormEvent, useState } from 'react';
import { AppData } from '../lib/useAppData';
import { ActionsRow, Packet, PacketTab } from '../components/Packet';
import { ChevronRightIcon } from '../components/Icons';
import { Segmented } from '../components/Segmented';
import { Sheet } from '../components/Sheet';
import { PlantType, describePlant } from '../lib/plants';
import { addDays, lastFrost, shortDate } from '../lib/dates';

const weeksLabel = (days: number): string => {
  const abs = Math.abs(days);
  const unit = abs % 7 === 0 ? (abs / 7 === 1 ? '1 week' : `${abs / 7} weeks`) : abs === 1 ? '1 day' : `${abs} days`;
  if (days === 0) return 'On last frost';
  return `${unit} ${days < 0 ? 'before' : 'after'} last frost`;
};

function TimingRow({ label, days, year }: { label: string; days: number | null; year: number }) {
  if (days === null) return null;
  return (
    <div className="stacked-row">
      <span className="row-label">{label}</span>
      <span className="row-value">{weeksLabel(days)}</span>
      <span className="row-date">{shortDate(addDays(lastFrost(year), days))}</span>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="side-row">
      <span className="row-label">{label}</span>
      <span className="row-value-right">{value}</span>
    </div>
  );
}

function PlantDetail({ plant, year }: { plant: PlantType; year: number }) {
  const hasSucc = plant.successionCount !== null && plant.successionIntervalDays !== null && plant.successionCount > 1;
  const soil = plant.directSowTempF ?? plant.transplantTempF;
  return (
    <Packet className="plant-packet" label={plant.name}>
      <div className="name-block">
        <h2 className="plant-name">{plant.name}</h2>
        {describePlant(plant) ? <p className="descriptor">{describePlant(plant)}</p> : null}
      </div>

      <PacketTab left="Timing" right={`Based on last frost ${shortDate(lastFrost(year))}`} />
      <TimingRow label="Start indoors" days={plant.indoorStartDays} year={year} />
      <TimingRow label="Transplant outdoors" days={plant.transplantDays} year={year} />
      <TimingRow label="Direct sow" days={plant.directSowDays} year={year} />
      {plant.indoorStartDays === null && plant.transplantDays === null && plant.directSowDays === null ? (
        <Row label="Planting" value="No dates set" />
      ) : null}
      <Row label="Succession" value={hasSucc ? `${plant.successionCount} plantings, every ${plant.successionIntervalDays! / 7} weeks` : 'One planting'} />
      <Row label="Days to maturity" value={plant.daysToMaturity} />

      <PacketTab left="Spacing and soil" />
      <Row label="Plant spacing" value={plant.plantSpacing} />
      <Row label="Row spacing" value={plant.rowSpacing} />
      <Row label="Seed depth" value={plant.seedDepth} />
      <Row label="Sun" value={plant.sun} />
      <Row label="Soil temperature" value={soil !== null && soil !== undefined ? `${soil}°F or warmer` : null} />
      <Row label="Soil pH" value={plant.soilPh} />

      <PacketTab left="Good to know" />
      <Row label="Frost tolerance" value={plant.frostTolerance} />
      <Row label="Plant family" value={plant.family} />
      <Row label="Water" value={plant.water} />
      {plant.notes ? <p className="plant-notes">{plant.notes}</p> : null}
    </Packet>
  );
}

type Draft = {
  name: string;
  indoorWeeks: string; indoorDir: 'before' | 'after';
  sowWeeks: string; sowDir: 'before' | 'after';
  transWeeks: string; transDir: 'before' | 'after';
  sowTemp: string; transTemp: string;
  succEvery: string; succCount: string;
  plantSpacing: string; rowSpacing: string; seedDepth: string; sun: string; soilPh: string;
  daysToMaturity: string; season: string; frostTolerance: string; family: string; water: string; notes: string;
};

const toWeeks = (days: number | null) => (days === null ? '' : String(Math.round(Math.abs(days) / 7)));
const toDir = (days: number | null): 'before' | 'after' => (days !== null && days > 0 ? 'after' : 'before');
const toDays = (weeks: string, dir: 'before' | 'after'): number | null => {
  if (weeks.trim() === '') return null;
  const n = parseInt(weeks, 10);
  if (Number.isNaN(n)) return null;
  return dir === 'before' ? -n * 7 : n * 7;
};
const num = (v: string): number | null => (v.trim() === '' || Number.isNaN(parseFloat(v)) ? null : parseFloat(v));
const txt = (v: string): string | null => v.trim() || null;

function makeDraft(p?: PlantType): Draft {
  return {
    name: p?.name ?? '',
    indoorWeeks: toWeeks(p?.indoorStartDays ?? null), indoorDir: toDir(p?.indoorStartDays ?? null),
    sowWeeks: toWeeks(p?.directSowDays ?? null), sowDir: toDir(p?.directSowDays ?? null),
    transWeeks: toWeeks(p?.transplantDays ?? null), transDir: toDir(p?.transplantDays ?? null),
    sowTemp: p?.directSowTempF?.toString() ?? '', transTemp: p?.transplantTempF?.toString() ?? '',
    succEvery: p?.successionIntervalDays ? String(p.successionIntervalDays / 7) : '', succCount: p?.successionCount?.toString() ?? '',
    plantSpacing: p?.plantSpacing ?? '', rowSpacing: p?.rowSpacing ?? '', seedDepth: p?.seedDepth ?? '', sun: p?.sun ?? '', soilPh: p?.soilPh ?? '',
    daysToMaturity: p?.daysToMaturity ?? '', season: p?.season ?? '', frostTolerance: p?.frostTolerance ?? '', family: p?.family ?? '', water: p?.water ?? '',
    notes: p?.notes ?? '',
  };
}

function PlantForm({ plant, data, onDone }: { plant?: PlantType; data: AppData; onDone: () => void }) {
  const [d, setD] = useState(() => makeDraft(plant));
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((prev) => ({ ...prev, [k]: v }));

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!d.name.trim()) return;
    const everyDays = num(d.succEvery);
    data.savePlant({
      id: plant?.id ?? crypto.randomUUID(),
      name: d.name.trim(),
      indoorStartDays: toDays(d.indoorWeeks, d.indoorDir),
      directSowDays: toDays(d.sowWeeks, d.sowDir),
      directSowTempF: num(d.sowTemp),
      transplantDays: toDays(d.transWeeks, d.transDir),
      transplantTempF: num(d.transTemp),
      successionIntervalDays: everyDays === null ? null : Math.round(everyDays * 7),
      successionCount: num(d.succCount),
      notes: txt(d.notes),
      season: txt(d.season), frostTolerance: txt(d.frostTolerance), daysToMaturity: txt(d.daysToMaturity),
      plantSpacing: txt(d.plantSpacing), rowSpacing: txt(d.rowSpacing), seedDepth: txt(d.seedDepth),
      sun: txt(d.sun), soilPh: txt(d.soilPh), family: txt(d.family), water: txt(d.water),
    });
    onDone();
  };

  const text = (id: string, label: string, key: keyof Draft, placeholder: string) => (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} className="input" value={d[key] as string} onChange={(e) => set(key, e.target.value as never)} placeholder={placeholder} />
    </div>
  );
  const when = (id: string, label: string, wk: keyof Draft, dir: keyof Draft) => (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <div className="when-row">
        <input id={id} className="input" type="number" inputMode="numeric" min={0} value={d[wk] as string} onChange={(e) => set(wk, e.target.value as never)} placeholder="Weeks" />
        <Segmented<'before' | 'after'> label={`${label}: before or after last frost`} value={d[dir] as 'before' | 'after'} onChange={(v) => set(dir, v as never)} options={[{ value: 'before', label: 'Before' }, { value: 'after', label: 'After' }]} />
      </div>
    </div>
  );

  return (
    <form onSubmit={save}>
      <ActionsRow status={plant ? 'Editing a plant' : 'Adding a plant'}>
        <button type="button" className="btn outline" onClick={onDone}>Cancel</button>
        <button type="submit" className="btn primary">Save</button>
      </ActionsRow>
      <Packet className="form-packet" label="Plant form">
        <div className="name-block">
          <h2 className="plant-name">{plant ? 'Edit plant' : 'New plant'}</h2>
          <label className="sr-only" htmlFor="pf-name">Plant name</label>
          <input id="pf-name" className="input" value={d.name} onChange={(e) => set('name', e.target.value)} placeholder="Plant name" required />
        </div>

        <PacketTab left="Timing" right="Based on last frost" />
        {when('pf-indoor', 'Start indoors', 'indoorWeeks', 'indoorDir')}
        {when('pf-trans', 'Transplant outdoors', 'transWeeks', 'transDir')}
        {when('pf-sow', 'Direct sow', 'sowWeeks', 'sowDir')}
        {text('pf-succ-every', 'Succession: weeks between plantings', 'succEvery', 'e.g. 2')}
        {text('pf-succ-count', 'Succession: number of plantings', 'succCount', 'e.g. 3')}
        {text('pf-maturity', 'Days to maturity', 'daysToMaturity', 'e.g. 60 to 85 days from transplant')}

        <PacketTab left="Spacing and soil" />
        {text('pf-spacing', 'Plant spacing', 'plantSpacing', 'e.g. 18 to 24 in')}
        {text('pf-row', 'Row spacing', 'rowSpacing', 'e.g. 36 in')}
        {text('pf-depth', 'Seed depth', 'seedDepth', 'e.g. 1/4 in')}
        {text('pf-sun', 'Sun', 'sun', 'e.g. Full sun')}
        {text('pf-sowtemp', 'Direct sow soil temperature (°F)', 'sowTemp', 'e.g. 60')}
        {text('pf-transtemp', 'Transplant soil temperature (°F)', 'transTemp', 'e.g. 60')}
        {text('pf-ph', 'Soil pH', 'soilPh', 'e.g. 6.2 to 6.8')}

        <PacketTab left="Good to know" />
        {text('pf-season', 'Season', 'season', 'e.g. Warm season')}
        {text('pf-frost', 'Frost tolerance', 'frostTolerance', 'e.g. Tender')}
        {text('pf-family', 'Plant family', 'family', 'e.g. Nightshade')}
        {text('pf-water', 'Water', 'water', 'e.g. 1 to 2 in per week')}
        <div className="form-field">
          <label htmlFor="pf-notes">Notes</label>
          <textarea id="pf-notes" className="input textarea" rows={4} value={d.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Anything worth remembering" />
        </div>
        {plant ? (
          <div className="form-field">
            <button type="button" className="btn danger block" onClick={() => { data.deletePlant(plant.id); onDone(); }}>Delete plant</button>
          </div>
        ) : null}
      </Packet>
    </form>
  );
}

type Panel = { kind: 'view'; id: string } | { kind: 'add' } | { kind: 'edit'; id: string } | null;

export function Plants({ data }: { data: AppData }) {
  const [panel, setPanel] = useState<Panel>(null);
  const sorted = [...data.plants].sort((a, b) => a.name.localeCompare(b.name));
  const selected = panel && panel.kind !== 'add' ? data.plants.find((p) => p.id === panel.id) : undefined;
  const year = data.today.getFullYear();
  const close = () => setPanel(null);

  return (
    <>
      <ActionsRow status={`${data.plants.length} plants`}>
        <button type="button" className="btn outline" onClick={() => setPanel({ kind: 'add' })}>Add plant</button>
      </ActionsRow>
      <Packet label="Plants">
        {sorted.length === 0 ? (
          <p className="empty">No plants yet.</p>
        ) : (
          <ul className="plain-list">
            {sorted.map((p) => (
              <li key={p.id}>
                <button type="button" className="list-button" onClick={() => setPanel({ kind: 'view', id: p.id })}>
                  <span className="list-name">{p.name}</span>
                  <ChevronRightIcon size={22} className="chevron" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Packet>

      {panel?.kind === 'view' && selected ? (
        <Sheet
          label={`${selected.name} details`}
          onClose={close}
          leading={<button type="button" className="link-button" onClick={() => setPanel({ kind: 'edit', id: selected.id })}>Edit</button>}
        >
          <PlantDetail plant={selected} year={year} />
        </Sheet>
      ) : null}
      {panel?.kind === 'add' ? (
        <Sheet label="Add a plant" onClose={close}>
          <PlantForm data={data} onDone={close} />
        </Sheet>
      ) : null}
      {panel?.kind === 'edit' && selected ? (
        <Sheet label={`Edit ${selected.name}`} onClose={close}>
          <PlantForm plant={selected} data={data} onDone={close} />
        </Sheet>
      ) : null}
    </>
  );
}
