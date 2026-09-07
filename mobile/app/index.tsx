import { Redirect } from 'expo-router';
import { useAppState } from '../src/store/AppState';

export default function Index() {
  const { user } = useAppState();
  return <Redirect href={user ? '/(app)/coach' : '/(auth)/login'} />;
}
