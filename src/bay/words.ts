import { useText } from '../locale'
import { bearing, type Good, type Island } from './map'
import type { BayCard, Entry } from './engine'

export const pieces: Record<
  BayCard,
  { art: string; tone: string; name: [string, string]; effect: [string, string] }
> = {
  wind: {
    art: 'monopoly',
    tone: 'roads',
    name: ['Viento a favor', 'Tailwind'],
    effect: [
      'Navega una vez más este turno. Recoge la carga al llegar, como de costumbre.',
      'Sail one extra step this turn. Collect cargo when you arrive as usual.',
    ],
  },
  supplies: {
    art: 'roads',
    tone: 'plenty',
    name: ['Suministros', 'Supplies'],
    effect: [
      'Recibe una madera y una arcilla para preparar tu próximo puerto.',
      'Take one timber and one clay to prepare for your next port.',
    ],
  },
  harvest: {
    art: 'plenty',
    tone: 'roads',
    name: ['Cosecha', 'Harvest'],
    effect: [
      'Elige un recurso y recibe dos unidades de ese tipo.',
      'Choose a resource and take two of that kind.',
    ],
  },
  watch: {
    art: 'knight',
    tone: 'knight',
    name: ['Vigía', 'Lookout'],
    effect: [
      'Mueve la tormenta a otra isla. Rescata un recurso de esa isla.',
      'Move the storm to another island. Salvage one resource from it.',
    ],
  },
  star: {
    art: 'hall',
    tone: 'point',
    name: ['Prestigio', 'Prestige'],
    effect: [
      'Ya vale un punto. Tus rivales lo verán al final de la partida.',
      'Already worth one point. Your rivals will see it at the end of the game.',
    ],
  },
}
const cargoNames: Record<Good, [string, string]> = {
  wood: ['Madera', 'Timber'],
  clay: ['Arcilla', 'Clay'],
  wool: ['Lana', 'Wool'],
  grain: ['Trigo', 'Grain'],
  ore: ['Mineral', 'Ore'],
}
const places: Record<Island['kind'], [string, string]> = {
  wood: ['Bosque', 'Forest'],
  clay: ['Colinas', 'Hills'],
  wool: ['Pradera', 'Meadow'],
  grain: ['Trigal', 'Fields'],
  ore: ['Montaña', 'Mountain'],
  town: ['Mercado', 'Market'],
}

export function useWords() {
  const t = useText()
  const names = [t('Tú', 'You'), 'Vera', 'Nico', 'Alba']
  const who = (i: number) => names[i]
  const card = (c: BayCard) => t(...pieces[c].name)
  const item = (k: Good) => t(...cargoNames[k])
  const place = (h: Island) => t(...places[h.kind])
  function orderName(idx: number) {
    return [
      t('Astillero', 'Shipyard'),
      t('Expedición', 'Expedition'),
      t('Fortaleza', 'Fortress'),
      t('Velas', 'Sails'),
      t('Fundición', 'Foundry'),
    ][idx]
  }
  function report(e: Entry) {
    const a = e.action
    switch (a[0]) {
      case 'roll': {
        const [x, y] = e.dice!
        return x + y === 7
          ? t('¡Un 7! Llega la tormenta.', 'A 7! The storm is here.')
          : t('Tirada de ', 'Roll of ') + x + ' + ' + y
      }
      case 'storm':
        return t('Tormenta en ', 'Storm on ') + bearing(a[1])
      case 'sail':
        return t('Travesía a ', 'Voyage to ') + bearing(a[1])
      case 'port':
        return t('Nuevo puerto en ', 'New port on ') + bearing(e.at)
      case 'light':
        return t('Nuevo faro en ', 'New beacon on ') + bearing(a[1])
      case 'deliver':
        return t('Entrega en ', 'Delivery to ') + bearing(e.at) + ' · +3'
      case 'trade':
        return (
          e.price +
          ' ' +
          item(a[1]).toLowerCase() +
          ' → ' +
          item(a[2]).toLowerCase() +
          ' · ' +
          (a[3] === -1 ? t('Mercado', 'Market') : who(a[3]))
        )
      case 'buy':
        return t('Compra de carta', 'Card purchased')
      case 'play':
        return card(a[1]) + (a[1] === 'watch' ? ' · ' + bearing(a[2]) : '')
      case 'end':
        return t('Fin de turno', 'Turn ended')
    }
  }
  return { who, card, item, place, orderName, report }
}
