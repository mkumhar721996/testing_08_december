import { useSyncExternalStore } from 'react'

export type Route =
  | { name: 'home' }
  | { name: 'defects'; projectId: number; page: number }
  | { name: 'defect'; defectId: number }

export function parseRoute(hash: string): Route {
  const [path, query = ''] = hash.replace(/^#/, '').split('?')
  const list = /^\/projects\/(\d+)\/defects$/.exec(path)
  if (list) {
    const page = Number(new URLSearchParams(query).get('page'))
    return { name: 'defects', projectId: Number(list[1]), page: Number.isInteger(page) && page >= 1 ? page : 1 }
  }
  const detail = /^\/defects\/(\d+)$/.exec(path)
  if (detail) return { name: 'defect', defectId: Number(detail[1]) }
  return { name: 'home' }
}

export const listHash = (projectId: number, page = 1) => `#/projects/${projectId}/defects?page=${page}`
export const detailHash = (defectId: number) => `#/defects/${defectId}`

export function navigate(hash: string) {
  window.location.hash = hash
}

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange)
  return () => window.removeEventListener('hashchange', onChange)
}

const getHash = () => window.location.hash

/** The current route; the hash string is the snapshot so it stays referentially stable. */
export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, getHash)
  return parseRoute(hash)
}
