import React, { useState, useEffect } from 'react';
import { Atom, X, Search } from 'lucide-react';

interface ConstantRow {
  symbol: string;
  name: string;
  value: string;
  approx?: string;
}

interface DimensionRow {
  quantity: string;
  siUnit: string;
  dimension: string;
}

interface ConversionRow {
  from: string;
  to: string;
  category: string;
}

const FUNDAMENTAL_CONSTANTS: ConstantRow[] = [
  { symbol: 'G', name: 'Universal Gravitational Constant', value: '6.674 × 10⁻¹¹ N·m²/kg²', approx: '≈ 6.7 × 10⁻¹¹' },
  { symbol: 'h', name: "Planck's Constant", value: '6.626 × 10⁻³⁴ J·s', approx: '≈ 6.63 × 10⁻³⁴' },
  { symbol: 'c', name: 'Speed of Light in Vacuum', value: '2.998 × 10⁸ m/s', approx: '3 × 10⁸ m/s' },
  { symbol: 'Nₐ', name: "Avogadro's Number", value: '6.022 × 10²³ mol⁻¹', approx: '6 × 10²³' },
  { symbol: 'R', name: 'Universal Gas Constant', value: '8.314 J/(mol·K) | 0.0821 L·atm/(mol·K)', approx: '≈ 8.3 or 25/3' },
  { symbol: 'k_B', name: 'Boltzmann Constant', value: '1.381 × 10⁻²³ J/K', approx: '≈ 1.38 × 10⁻²³' },
  { symbol: 'e', name: 'Elementary Charge', value: '1.602 × 10⁻¹⁹ C', approx: '1.6 × 10⁻¹⁹ C' },
  { symbol: 'mₑ', name: 'Mass of Electron', value: '9.109 × 10⁻³¹ kg', approx: '9.1 × 10⁻³¹ kg' },
  { symbol: 'mₚ', name: 'Mass of Proton', value: '1.673 × 10⁻²⁷ kg', approx: '1.67 × 10⁻²⁷ kg' },
  { symbol: 'ε₀', name: 'Permittivity of Free Space', value: '8.854 × 10⁻¹² C²/(N·m²)', approx: '8.85 × 10⁻¹²' },
  { symbol: 'kₑ', name: "Coulomb's Constant (1/4πε₀)", value: '8.988 × 10⁹ N·m²/C²', approx: '9 × 10⁹' },
  { symbol: 'F', name: 'Faraday Constant', value: '96,485 C/mol', approx: '96,500 C/mol' },
  { symbol: 'g', name: 'Acceleration due to Gravity', value: '9.81 m/s²', approx: '≈ 10 m/s²' },
  { symbol: 'σ', name: 'Stefan-Boltzmann Constant', value: '5.67 × 10⁻⁸ W/(m²·K⁴)', approx: '5.67 × 10⁻⁸' }
];

const SI_DIMENSIONS: DimensionRow[] = [
  { quantity: 'Force (F)', siUnit: 'N = kg·m/s²', dimension: '[M L T⁻²]' },
  { quantity: 'Work / Energy (W, E)', siUnit: 'J = N·m = kg·m²/s²', dimension: '[M L² T⁻²]' },
  { quantity: 'Power (P)', siUnit: 'W = J/s', dimension: '[M L² T⁻³]' },
  { quantity: 'Pressure / Stress', siUnit: 'Pa = N/m²', dimension: '[M L⁻¹ T⁻²]' },
  { quantity: 'Momentum / Impulse', siUnit: 'kg·m/s = N·s', dimension: '[M L T⁻¹]' },
  { quantity: 'Angular Momentum / h', siUnit: 'J·s = kg·m²/s', dimension: '[M L² T⁻¹]' },
  { quantity: 'Electric Charge (q)', siUnit: 'C = A·s', dimension: '[A T]' },
  { quantity: 'Electric Potential (V)', siUnit: 'V = J/C', dimension: '[M L² T⁻³ A⁻¹]' },
  { quantity: 'Resistance (R)', siUnit: 'Ω = V/A', dimension: '[M L² T⁻³ A⁻²]' },
  { quantity: 'Capacitance (C)', siUnit: 'F = C/V', dimension: '[M⁻¹ L⁻² T⁴ A²]' },
  { quantity: 'Magnetic Field (B)', siUnit: 'T = N/(A·m)', dimension: '[M T⁻² A⁻¹]' },
  { quantity: 'Viscosity (η)', siUnit: 'Pa·s = N·s/m²', dimension: '[M L⁻¹ T⁻¹]' },
  { quantity: 'Surface Tension (γ)', siUnit: 'N/m = J/m²', dimension: '[M T⁻²]' },
  { quantity: 'Gravitational Const. (G)', siUnit: 'N·m²/kg²', dimension: '[M⁻¹ L³ T⁻²]' }
];

const UNIT_CONVERSIONS: ConversionRow[] = [
  { category: 'Energy', from: '1 eV', to: '1.6 × 10⁻¹⁹ J' },
  { category: 'Energy', from: '1 cal', to: '4.184 J (≈ 4.2 J)' },
  { category: 'Energy', from: '1 kWh', to: '3.6 × 10⁶ J (3.6 MJ)' },
  { category: 'Energy', from: '1 amu (u)', to: '1.66 × 10⁻²⁷ kg = 931.5 MeV' },
  { category: 'Pressure', from: '1 atm', to: '101.325 kPa = 760 mmHg = 760 torr = 1.013 bar' },
  { category: 'Volume', from: '1 L (1 dm³)', to: '10⁻³ m³ = 1000 cm³ (mL)' },
  { category: 'Length', from: '1 Å (Angstrom)', to: '10⁻¹⁰ m = 0.1 nm' },
  { category: 'Length', from: '1 nm', to: '10⁻⁹ m' },
  { category: 'Speed', from: '1 m/s', to: '3.6 km/h (divide km/h by 3.6 → m/s)' },
  { category: 'Temp', from: 'Kelvin (K)', to: '°C + 273.15' },
  { category: 'Gas STP', from: '1 mol ideal gas (STP)', to: '22.414 dm³ (L) at 0°C, 1 atm' },
  { category: 'Angle', from: '1 rad', to: '57.3° (π rad = 180°)' }
];

interface ConstantsUnitsDrawerProps {
  compact?: boolean;
  headless?: boolean;
}

export const ConstantsUnitsDrawer: React.FC<ConstantsUnitsDrawerProps> = ({
  compact = false,
  headless = false
}) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'constants' | 'units' | 'conversions'>('constants');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!headless) return;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.type === 'open_constants') {
        setOpen(true);
      }
    };
    window.addEventListener('nmdcat:action', handler);
    return () => window.removeEventListener('nmdcat:action', handler);
  }, [headless]);

  const q = query.trim().toLowerCase();

  const filteredConstants = FUNDAMENTAL_CONSTANTS.filter(
    (c) => !q || c.symbol.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.value.toLowerCase().includes(q)
  );
  const filteredDimensions = SI_DIMENSIONS.filter(
    (d) => !q || d.quantity.toLowerCase().includes(q) || d.siUnit.toLowerCase().includes(q) || d.dimension.toLowerCase().includes(q)
  );
  const filteredConversions = UNIT_CONVERSIONS.filter(
    (c) => !q || c.from.toLowerCase().includes(q) || c.to.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
  );

  return (
    <>
      {!headless && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={
            compact
              ? 'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-800 text-[#141416] dark:text-[#BCA7FF] hover:bg-slate-700 border border-slate-700 transition-colors cursor-pointer'
              : 'px-3 py-2 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer'
          }
          title="Quick Physics & Chemistry Constants, SI Units & Conversions"
        >
          <Atom className="w-3.5 h-3.5 text-[#141416] dark:text-[#BCA7FF]" />
          <span>Constants &amp; Units</span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Atom className="w-4 h-4 text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF]" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Constants, SI Units &amp; Conversions
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Close constants drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search & Tabs */}
            <div className="p-3 border-b border-slate-200 dark:border-slate-700 space-y-2.5 bg-slate-50 dark:bg-slate-800/50">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter constants, units, eV, atm, Planck..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#BCA7FF]"
                />
              </div>
              <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-900 text-xs">
                {[
                  { id: 'constants', label: 'Constants' },
                  { id: 'units', label: 'SI & Dim.' },
                  { id: 'conversions', label: 'Conversions' }
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id as any)}
                    className={`py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                      tab === t.id
                        ? 'bg-white dark:bg-slate-800 text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF] shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar text-xs">
              {tab === 'constants' &&
                filteredConstants.map((c) => (
                  <div
                    key={c.symbol + c.name}
                    className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-slate-100">
                        <span className="font-mono text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF] mr-1.5">{c.symbol}</span>
                        {c.name}
                      </p>
                      <p className="font-mono text-[11px] text-slate-700 dark:text-slate-300 mt-0.5">{c.value}</p>
                    </div>
                    {c.approx && (
                      <span className="shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#BCA7FF]/20 dark:bg-[#BCA7FF]/20 text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF]">
                        {c.approx}
                      </span>
                    )}
                  </div>
                ))}

              {tab === 'units' &&
                filteredDimensions.map((d) => (
                  <div
                    key={d.quantity}
                    className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{d.quantity}</p>
                      <p className="font-mono text-[11px] text-slate-600 dark:text-slate-400">{d.siUnit}</p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-900 text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF]">
                      {d.dimension}
                    </span>
                  </div>
                ))}

              {tab === 'conversions' &&
                filteredConversions.map((c, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-slate-100">{c.from}</span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
                        {c.category}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-[#141416] dark:text-[#BCA7FF] dark:text-[#141416] dark:text-[#BCA7FF]">= {c.to}</p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
