import { useAuth } from '../hooks/useAuth';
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
