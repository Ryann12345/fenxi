import { ConfigProvider, theme, App as AntApp } from 'antd';
import { AppProvider } from './context/AppContext';
import MainLayout from './components/MainLayout/MainLayout';

const App: React.FC = () => {
  return (
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#1890ff',
          borderRadius: 8,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
        },
        components: {
          Card: {
            borderRadiusLG: 12,
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
          },
          Button: {
            borderRadius: 6
          },
          Input: {
            borderRadius: 6
          },
          Select: {
            borderRadius: 6
          }
        }
      }}
    >
      <AntApp>
        <AppProvider>
          <MainLayout />
        </AppProvider>
      </AntApp>
    </ConfigProvider>
  );
};

export default App;
