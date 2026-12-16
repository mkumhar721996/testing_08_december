export interface Category {
  id: string
  name: string
}

export interface MenuItem {
  id: string
  name: string
  description: string
  price_cents: number
  sold_out: boolean
  photo_url: string | null
  allergens: string[]
}

export interface MenuSectionData {
  category: Category
  items: MenuItem[]
}

export interface MenuResponse {
  categories: Category[]
  sections: MenuSectionData[]
  total_count: number
}

export interface MenuFilter {
  q: string
  category: string | null
}
