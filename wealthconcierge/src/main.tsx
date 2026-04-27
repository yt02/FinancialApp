import { AppRegistry } from 'react-native';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Register the app
AppRegistry.registerComponent('App', () => App);

// Get the application element
// @ts-ignore
const { element } = AppRegistry.getApplication('App', { initialProps: {} });

// Render the application using React 19 createRoot
const rootTag = document.getElementById('root');
if (rootTag) {
  const root = createRoot(rootTag);
  root.render(element);
}
