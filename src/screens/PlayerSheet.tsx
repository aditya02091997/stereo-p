import { UAT } from '../app-info'
import { choice, ERAS } from '../lib/choice'
import { ERA_NAMES, type Era } from '../lib/era'
import { setColour, THEMES, useColour, type ThemeName } from '../lib/themes'
import { Icon, Key, Sheet } from '../parts'

const SHORT: Record<Era, string> = { turntable: 'Turntable', radio: 'Radio', cassette: 'Cassette', cd: 'CD player', wheel: 'Click wheel', modern: 'Touchscreen' }

/** Her colour, and which player shows. Every tap applies at once, and the sheet stays open. */
export function PlayerSheet({ onClose }: { onClose: () => void }) {
  const colour = useColour()
  const chosen = choice.use()
  const auto = chosen === 'auto'
  return (
    <Sheet title="Player and colour" light onClose={onClose}>
      <div className="sws" role="group" aria-label="Colour">
        {(Object.keys(THEMES) as ThemeName[]).map((name) => {
          const t = THEMES[name]
          return (
            <button type="button" key={name} aria-pressed={name === colour} aria-label={t.name} onClick={() => setColour(name)}>
              <i style={{ background: t.shell, borderColor: t.ink }}>{name === colour && <Icon name="check" colour={t.ink} />}</i>
              {t.name.split(' ')[0]}
            </button>
          )
        })}
      </div>
      <div role="group" aria-label="Player">
        <button type="button" className="auto" aria-pressed={auto} onClick={() => choice.set('auto')}>
          <Icon name="match" size={30} />
          <span className="m">Match the song<span>{auto ? 'The player follows each song’s year' : 'Go back to a player from each song’s year'}</span></span>
          {auto && <Icon name="check" />}
        </button>
        <p className="or">Or keep one player for every song</p>
        <div className="six">
          {ERAS.map((era) => (
            <button type="button" key={era} aria-pressed={era === chosen} aria-label={`${ERA_NAMES[era]} for every song`} onClick={() => choice.set(era)}>
              {/* Still pictures with a plain sample cover, made by scripts/pictures.mjs. */}
              <i><img src={`/players/${era}-${colour}.webp`} width={74} height={160} alt="" />{era === chosen && <em><Icon name="check" size={18} colour="#fff" /></em>}</i>
              {SHORT[era]}
            </button>
          ))}
        </div>
      </div>
      {UAT && <p className="q" style={{ textAlign: 'center' }}>Test version, build {UAT}</p>}
      <Key onClick={onClose}>Done</Key>
    </Sheet>
  )
}
