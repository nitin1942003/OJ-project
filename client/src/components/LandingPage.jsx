import { useAuth } from '../hooks/useAuth';
import { WelcomePage } from './Welcome';
import { Home } from './Home';

export function LandingPage() {
  const { auth } = useAuth();
  return auth?.user ? <WelcomePage/> : <Home/>;
}
