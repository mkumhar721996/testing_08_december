import MenuItemCard from './MenuItemCard'
import type { MenuSectionData } from './types'

export default function MenuSection({ section }: { section: MenuSectionData }) {
  const headingId = `h-${section.category.id}`
  return (
    <section className="category" aria-labelledby={headingId}>
      <h2 id={headingId}>{section.category.name}</h2>
      <div className="menu-grid">
        {section.items.map((item) => (
          <MenuItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  )
}
