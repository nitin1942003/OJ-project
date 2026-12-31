import { useAuth } from '../hooks/useAuth';
import { WelcomePage } from './Welcome';
import { Home } from './Home';
import { ProblemsPage } from './Problems';
import { ProblemDetailPage } from './Problem';
import { PublicCatalog, PublicProblem } from './PublicCatalog';

export function ProblemBrowsing() {
  const { auth } = useAuth();
  return auth?.user ? <ProblemsPage/> : <PublicCatalog/>;
}

export function ProblemBrowsingDetail() {
  const { auth } = useAuth();
  return auth?.user ? <ProblemDetailPage/> : <PublicProblem/>;
}

export function LandingPage() {
  const { auth } = useAuth();
  return auth?.user ? <WelcomePage/> : <Home/>;
}
