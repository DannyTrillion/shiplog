import { AppFrame, Toasts } from './components/Shell'
import { Skipper } from './components/Skipper'
import { Empty } from './components/ui'
import { AppProvider } from './lib/app'
import { href, useRoute } from './lib/router'
import { BuilderPage } from './pages/Builder'
import { Explore } from './pages/Explore'
import { Feed } from './pages/Feed'
import { Home } from './pages/Home'
import { Leaderboard } from './pages/Leaderboard'
import { NewProject } from './pages/NewProject'
import { ProjectPage } from './pages/Project'
import { ReleasePage } from './pages/ReleasePage'

function Routes() {
  const route = useRoute()
  if (route.name === 'home') {
    return (
      <>
        <Home />
        <Toasts />
        <Skipper />
      </>
    )
  }
  let view
  switch (route.name) {
    case 'explore':
      view = <Explore key={`${route.category ?? ''}?${route.q ?? ''}`} category={route.category} initialQuery={route.q} />
      break
    case 'feed':
      view = <Feed />
      break
    case 'leaderboard':
      view = <Leaderboard />
      break
    case 'new':
      view = <NewProject />
      break
    case 'project':
      view = <ProjectPage key={route.slug} slug={route.slug} />
      break
    case 'release':
      view = <ReleasePage key={`${route.slug}/${route.n}`} slug={route.slug} n={route.n} />
      break
    case 'builder':
      view = <BuilderPage key={route.addr} addr={route.addr} />
      break
    default:
      view = (
        <Empty
          title="Page not found"
          action={
            <a className="btn-ghost" href={href.home()}>
              Go home
            </a>
          }
        />
      )
  }
  return (
    <>
      <AppFrame route={route}>{view}</AppFrame>
      <Toasts />
      <Skipper />
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Routes />
    </AppProvider>
  )
}
