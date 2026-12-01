import { HomeIcon, Pages, RunPanel, TrendingUpIcon } from '@dashagent/dashboard';
import { Authority } from './pages/Authority';
import { Home } from './pages/Home';

export default function App() {
  return (
    <>
      <Pages
        layout="sidebar"
        header={{ title: 'SEO Studio' }}
        pages={[
          { id: 'home', title: 'Home', icon: <HomeIcon />, content: <Home /> },
          { id: 'authority', title: 'Authority', icon: <TrendingUpIcon />, content: <Authority /> },
        ]}
      />
      <RunPanel />
    </>
  );
}
