type IconName = 'plus' | 'trash' | 'tag' | 'user' | 'check'

export default function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" aria-hidden="true">
      <use href={`/icons.svg#i-${name}`} />
    </svg>
  )
}
