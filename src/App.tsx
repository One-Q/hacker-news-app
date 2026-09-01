import { SafeAreaProvider } from 'react-native-safe-area-context';

import { StoriesScreen } from './screens/StoriesScreen';

const App = () => {
  return (
    <SafeAreaProvider>
      <StoriesScreen />
    </SafeAreaProvider>
  );
};

export default App;