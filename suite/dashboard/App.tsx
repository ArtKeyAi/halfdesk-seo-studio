import {
  ActivityIcon,
  ChartIcon,
  ClipboardCheckIcon,
  HomeIcon,
  LinkIcon,
  NewspaperIcon,
  Pages,
  PenIcon,
  RunPanel,
  SearchIcon,
  SettingsIcon,
  StatusDot,
  TrendingUpIcon,
  useApprovals,
  UsersIcon,
} from '@dashagent/dashboard';
import { Activity } from './pages/Activity';
import { Authority } from './pages/Authority';
import { Backlinks } from './pages/Backlinks';
import { Content } from './pages/Content';
import { Home } from './pages/Home';
import { Keywords } from './pages/Keywords';
import { LinkBuilding } from './pages/LinkBuilding';
import { Rankings } from './pages/Rankings';
import { Settings } from './pages/Settings';
import { SiteHealth } from './pages/SiteHealth';
import { Voice } from './pages/Voice';

export default function App() {
  const approvals = useApprovals().data ?? [];
  const waiting = (kind: string) => approvals.some((approval) => approval.type === 'gate' && approval.gate.spec.kind === kind);
  const dot = (on: boolean) => (on ? <StatusDot tone="waiting" /> : undefined);
  const other = approvals.some((approval) => approval.type !== 'gate' || !['publish', 'send', 'money'].includes(approval.gate.spec.kind));
  return (
    <>
      <Pages
        layout="sidebar"
        header={{ title: 'SEO Studio' }}
        pages={[
          { id: 'home', title: 'Home', icon: <HomeIcon />, content: <Home /> },
          { id: 'keywords', title: 'Keywords', icon: <SearchIcon />, content: <Keywords /> },
          { id: 'content', title: 'Content', icon: <NewspaperIcon />, content: <Content />, badge: dot(waiting('publish')) },
          { id: 'links', title: 'Link building', icon: <UsersIcon />, content: <LinkBuilding />, badge: dot(waiting('send')) },
          { id: 'backlinks', title: 'Backlinks', icon: <LinkIcon />, content: <Backlinks /> },
          { id: 'authority', title: 'Authority', icon: <TrendingUpIcon />, content: <Authority /> },
          { id: 'rankings', title: 'Rankings', icon: <ChartIcon />, content: <Rankings />, badge: dot(waiting('money')) },
          { id: 'health', title: 'Site health', icon: <ClipboardCheckIcon />, content: <SiteHealth /> },
          { id: 'voice', title: 'Voice', icon: <PenIcon />, content: <Voice /> },
          { id: 'activity', title: 'Activity', icon: <ActivityIcon />, group: 'secondary', content: <Activity />, badge: dot(other) },
          { id: 'settings', title: 'Settings', icon: <SettingsIcon />, group: 'secondary', content: <Settings /> },
        ]}
      />
      <RunPanel
        labels={{
          strategist: 'Planning',
          writer: 'Writing the draft',
          humanizer: 'Making it read human',
          'seo-editor': 'On-page SEO',
          prospector: 'Finding prospects',
          'outreach-writer': 'Writing the emails',
          analyst: 'Analysing',
          'check-post': 'Checking the post',
          'check-dr': 'Checking Domain Rating',
          'check-links': 'Checking links',
          'audit-site': 'Crawling the site',
          'publish-post': 'Publishing',
          'send-email': 'Sending',
        }}
        outputs={{ posts: 'post' }}
      />
    </>
  );
}
