import type { Species } from './catalog';

export function searchCatalog(
  catalog: readonly Species[],
  pack: Species['pack'],
  query: string,
  shiny?: boolean
) {
  const q = query.trim().toLowerCase().replace(/^#/, '');
  return catalog
    .filter(
      (p) =>
        p.pack === pack &&
        (pack !== 'pokemon' ||
          shiny === undefined ||
          p.variant === (shiny ? 'shiny' : 'default')) &&
        (!q ||
          `${p.name} ${p.variant}`.toLowerCase().includes(q) ||
          p.searchAliases?.some((alias) => alias.toLowerCase().includes(q)) ||
          (p.dexId != null &&
            /^\d+$/.test(q) &&
            (String(p.dexId).padStart(3, '0').startsWith(q) || p.dexId === Number(q))))
    )
    .sort(
      (a, b) =>
        (a.dexId ?? Number.MAX_SAFE_INTEGER) - (b.dexId ?? Number.MAX_SAFE_INTEGER) ||
        a.name.localeCompare(b.name) ||
        a.variant.localeCompare(b.variant)
    );
}
