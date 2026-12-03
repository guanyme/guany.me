import seedSnapshot from '../../content/home-snapshot.json'
import type { HomeSnapshot } from '#/types/home-snapshot'

const snapshots = import.meta.glob<HomeSnapshot>('../../content/home-snapshot.generated.json', {
  eager: true,
  import: 'default',
})

export const homeSnapshot: HomeSnapshot =
  snapshots['../../content/home-snapshot.generated.json'] ?? seedSnapshot
