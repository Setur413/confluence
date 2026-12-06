import { createRootRoute, createRoute, createRouter, Link, Outlet } from '@tanstack/react-router'
import Home from './pages/Home'
import CandlesTest from './pages/CandlesTest'
import NewsTest from './pages/NewsTest'
import BuilderTest from './pages/BuilderTest'
import StructureTest from './pages/StructureTest'

const rootRoute = createRootRoute({
  component: () => (
    <>
      <nav style={{ display: 'flex', gap: 16, padding: '12px 24px', borderBottom: '1px solid var(--border)' }}>
        <Link to="/">Home</Link>
        <Link to="/candles-test">Candles test</Link>
        <Link to="/news-test">News test</Link>
        <Link to="/builder-test">Builder test</Link>
        <Link to="/structure-test">Structure test</Link>
      </nav>
      <Outlet />
    </>
  ),
})

const homeRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: Home })
const candlesTestRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/candles-test',
  component: CandlesTest,
})

const newsTestRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/news-test',
  component: NewsTest,
})

const builderTestRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/builder-test',
  component: BuilderTest,
})

const structureTestRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/structure-test',
  component: StructureTest,
})

const routeTree = rootRoute.addChildren([
  homeRoute,
  candlesTestRoute,
  newsTestRoute,
  builderTestRoute,
  structureTestRoute,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
