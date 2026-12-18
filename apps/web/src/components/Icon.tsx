import sprite from '../../design/icons.svg?url'

type IconName = 'check' | 'flag' | 'users' | 'trash'

export default function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`${sprite}#i-${name}`} />
    </svg>
  )
}
