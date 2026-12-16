import { Footer, Header, Page, Toasts } from './components/Shell'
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
  let view
  switch (route.name) {
    case 'home':
      view = <Home />
      break
    case 'explore':
      view = <Explore key={route.category ?? ''} category={route.category} />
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
        <Page>
          <Empty title="Page not found" action={<a className="btn-ghost" href={href.home()}>Go home</a>} />
        </Page>
      )
  }
  return (
    <div className="page-glow min-h-screen overflow-x-clip">
      <Header route={route} />
      {view}
      <Footer />
      <Toasts />
    </div>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Routes />
    </AppProvider>
  )
}
