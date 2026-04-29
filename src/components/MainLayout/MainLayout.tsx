import { useState } from 'react';
import { Layout, Button, Tooltip, Dropdown, MenuProps, Typography } from 'antd';
import {
  SettingOutlined,
  DatabaseOutlined,
  MessageOutlined,
  BarChartOutlined,
  UserOutlined
} from '@ant-design/icons';
import { useAppContext } from '../../context/AppContext';
import Sidebar from '../Sidebar/Sidebar';
import StatsCards from '../StatsCards/StatsCards';
import DataPreview from '../DataPreview/DataPreview';
import ChatArea from '../ChatArea/ChatArea';
import ChartCards from '../ChartCards/ChartCards';
import LLMConfig from '../LLMConfig/LLMConfig';

const { Header, Content } = Layout;
const { Title } = Typography;

type ActiveTab = 'data' | 'chat' | 'charts';

const MainLayout: React.FC = () => {
  const { currentDataset, isLoading } = useAppContext();
  const [configVisible, setConfigVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('data');

  const headerMenu: MenuProps['items'] = [
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '模型配置',
      onClick: () => setConfigVisible(true)
    },
    {
      key: 'help',
      label: '使用帮助',
      onClick: () => {
        // TODO: 打开帮助文档
      }
    }
  ];

  const tabs = [
    { key: 'data' as ActiveTab, label: '数据预览', icon: <DatabaseOutlined /> },
    { key: 'chat' as ActiveTab, label: '智能问答', icon: <MessageOutlined /> },
    { key: 'charts' as ActiveTab, label: '图表分析', icon: <BarChartOutlined /> }
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sidebar />
      
      <Layout>
        <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            zIndex: 1
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            {tabs.map((tab) => (
              <Button
                key={tab.key}
                type={activeTab === tab.key ? 'primary' : 'text'}
                icon={tab.icon}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
              </Button>
            ))}
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {isLoading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div className="loading-spinner" />
                <span style={{ color: '#1890ff' }}>AI分析中...</span>
              </div>
            )}
            
            {currentDataset && (
              <Tooltip title={`当前数据集: ${currentDataset.name}`}>
                <Button type="text" icon={<DatabaseOutlined />}>
                  {currentDataset.name}
                </Button>
              </Tooltip>
            )}
            
            <Dropdown menu={{ items: headerMenu }} trigger={['click']}>
              <Button type="text" icon={<UserOutlined />} />
            </Dropdown>
          </div>
        </Header>

        <Content
          style={{
            margin: '24px',
            overflow: 'auto',
            background: '#f0f2f5',
            padding: 24,
            borderRadius: 8
          }}
        >
          <StatsCards />
          
          {activeTab === 'data' && <DataPreview />}
          
          {activeTab === 'chat' && <ChatArea />}
          
          {activeTab === 'charts' && <ChartCards />}
        </Content>
      </Layout>

      <LLMConfig 
        visible={configVisible} 
        onClose={() => setConfigVisible(false)} 
      />

      <style>{`
        .loading-spinner {
          width: 16px;
          height: 16px;
          border: 2px solid #1890ff;
          border-top-color: transparent;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
        
        ::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        
        ::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 3px;
        }
        
        ::-webkit-scrollbar-thumb {
          background: #c1c1c1;
          border-radius: 3px;
        }
        
        ::-webkit-scrollbar-thumb:hover {
          background: #a8a8a8;
        }
      `}</style>
    </Layout>
  );
};

export default MainLayout;
