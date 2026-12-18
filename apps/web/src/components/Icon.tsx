export type IconName = 'kanban' | 'flag' | 'users' | 'plus' | 'home' | 'check' | 'sliders'

export default function Icon({ name, large = false }: { name: IconName; large?: boolean }) {
  return (
    <svg className={large ? 'icon icon-lg' : 'icon'} aria-hidden="true">
      <use href={`#i-${name}`} />
    </svg>
  )
}
