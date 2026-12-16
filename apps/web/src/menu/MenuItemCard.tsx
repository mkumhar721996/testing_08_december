import sprite from '../../design/icons.svg'
import type { MenuItem } from './types'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export default function MenuItemCard({ item }: { item: MenuItem }) {
  return (
    <article className={`card menu-item${item.sold_out ? ' is-soldout' : ''}`}>
      {item.photo_url ? (
        <img className="photo" src={item.photo_url} alt={`Photo of ${item.name}`} />
      ) : (
        <div className="photo photo-none" role="img" aria-label={`No photo available for ${item.name}`}>
          <span>
            <svg className="icon" aria-hidden="true">
              <use href={`${sprite}#i-tag`} />
            </svg>
            No photo yet
          </span>
        </div>
      )}
      <div className="menu-item-body">
        <div className="item-row">
          <h3 className="item-name">{item.name}</h3>
          <span className="item-price">{money.format(item.price_cents / 100)}</span>
        </div>
        {item.sold_out && (
          <div>
            <span className="badge badge-danger">Sold out</span>
          </div>
        )}
        <p className="item-desc">{item.description}</p>
        <p className="item-allergens">
          {item.allergens.length ? (
            <>
              <strong>Allergens:</strong> {item.allergens.map(capitalise).join(', ')}
            </>
          ) : (
            'No allergen details listed'
          )}
        </p>
      </div>
    </article>
  )
}
