import { useState } from 'react';
import { Layout, Menu, Upload, Button, Card, List, Typography, Tag, Divider, Modal, Popconfirm, App } from 'antd';
import { 
  UploadOutlined, 
  DatabaseOutlined, 
  HistoryOutlined, 
  DeleteOutlined, 
  ReloadOutlined,
  PlusOutlined
} from '@ant-design/icons';
import { useAppContext } from '../../context/AppContext';
import { parseCSV, builtinDatasets, loadBuiltinDataset } from '../../utils/dataUtils';
import type { UploadProps } from 'antd';

const { Sider } = Layout;
const { Text, Title } = Typography;

const Sidebar: React.FC = () => {
  const { message } = App.useApp();
  const { datasets, chatHistory, addDataset, loadChatHistory, deleteChatHistory, setLoading, setError } = useAppContext();
  const [activeKey, setActiveKey] = useState<string>('data');
  const [builtinModalVisible, setBuiltinModalVisible] = useState(false);

  const uploadProps: UploadProps = {
    name: 'file',
    accept: '.csv',
    showUploadList: false,
    beforeUpload: async (file) => {
      if (file.type !== 'text/csv' && !file.name.endsWith('.csv')) {
        message.error('只支持CSV文件');
        return false;
      }
      
      setLoading(true);
      try {
        const dataset = await parseCSV(file);
        addDataset(dataset);
        message.success(`成功加载数据集: ${dataset.name}`);
      } catch (error) {
        setError(error instanceof Error ? error.message : '文件解析失败');
        message.error('文件解析失败');
      } finally {
        setLoading(false);
      }
      
      return false;
    }
  };

  const handleLoadBuiltin = (index: number) => {
    try {
      const dataset = loadBuiltinDataset(index);
      addDataset(dataset);
      message.success(`成功加载内置数据集: ${dataset.name}`);
      setBuiltinModalVisible(false);
    } catch (error) {
      message.error('加载内置数据集失败');
    }
  };

  const handleLoadHistory = (id: string) => {
    loadChatHistory(id);
    message.success('已加载历史对话');
  };

  const handleDeleteHistory = (id: string) => {
    deleteChatHistory(id);
    message.success('已删除历史记录');
  };

  const menuItems = [
    {
      key: 'data',
      icon: <DatabaseOutlined />,
      label: '数据源',
    },
    {
      key: 'history',
      icon: <HistoryOutlined />,
      label: '问答历史',
    }
  ];

  return (
    <>
      <Sider
        width={320}
        style={{
          background: '#fff',
          borderRight: '1px solid #f0f0f0',
          height: '100vh',
          overflow: 'auto'
        }}
      >
        <div style={{ padding: 16, borderBottom: '1px solid #f0f0f0' }}>
          <Title level={4} style={{ margin: 0, color: '#1890ff' }}>
            AI数据分析助手
          </Title>
          <Text type="secondary" style={{ fontSize: 12 }}>
            智能数据分析平台
          </Text>
        </div>

        <Menu
          mode="inline"
          selectedKeys={[activeKey]}
          onClick={({ key }) => setActiveKey(key)}
          style={{ borderRight: 'none' }}
          items={menuItems}
        />

        <div style={{ padding: 16 }}>
          {activeKey === 'data' && (
            <div>
              <div style={{ marginBottom: 16 }}>
                <Upload {...uploadProps}>
                  <Button type="primary" icon={<UploadOutlined />} block size="large">
                    上传CSV文件
                  </Button>
                </Upload>
              </div>
              
              <Button 
                icon={<PlusOutlined />} 
                block 
                onClick={() => setBuiltinModalVisible(true)}
              >
                使用内置测试数据
              </Button>

              <Divider>已加载的数据</Divider>

              <List
                dataSource={datasets}
                locale={{ emptyText: '暂无数据，请上传CSV或使用内置数据' }}
                renderItem={(item) => (
                  <Card 
                    size="small" 
                    style={{ marginBottom: 8, cursor: 'pointer' }}
                    hoverable
                  >
                    <List.Item.Meta
                      avatar={<DatabaseOutlined style={{ fontSize: 24, color: '#1890ff' }} />}
                      title={
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Text strong>{item.name}</Text>
                          <Tag color={item.source === 'builtin' ? 'blue' : 'green'}>
                            {item.source === 'builtin' ? '内置' : '上传'}
                          </Tag>
                        </div>
                      }
                      description={
                        <div>
                          <Text type="secondary">
                            {item.rowCount} 行 × {item.columnCount} 列
                          </Text>
                          {item.fields.some(f => f.missingCount > 0) && (
                            <Tag color="orange" style={{ marginLeft: 8 }}>
                              有缺失值
                            </Tag>
                          )}
                        </div>
                      }
                    />
                  </Card>
                )}
              />
            </div>
          )}

          {activeKey === 'history' && (
            <div>
              <Title level={5}>历史对话</Title>
              
              <List
                dataSource={chatHistory}
                locale={{ emptyText: '暂无历史对话' }}
                renderItem={(item) => (
                  <Card 
                    size="small" 
                    style={{ marginBottom: 8 }}
                    actions={[
                      <ReloadOutlined key="load" onClick={() => handleLoadHistory(item.id)} />,
                      <Popconfirm
                        title="确定要删除这条历史记录吗？"
                        onConfirm={() => handleDeleteHistory(item.id)}
                        okText="确定"
                        cancelText="取消"
                      >
                        <DeleteOutlined key="delete" />
                      </Popconfirm>
                    ]}
                  >
                    <List.Item.Meta
                      avatar={<HistoryOutlined style={{ color: '#52c41a' }} />}
                      title={
                        <Text strong ellipsis style={{ maxWidth: 180, display: 'block' }}>
                          {item.datasetName}
                        </Text>
                      }
                      description={
                        <div>
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            {item.messages.length} 条消息
                          </Text>
                          <br />
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            最后更新: {new Date(item.updatedAt).toLocaleString()}
                          </Text>
                        </div>
                      }
                    />
                  </Card>
                )}
              />
            </div>
          )}
        </div>
      </Sider>

      <Modal
        title="选择内置测试数据"
        open={builtinModalVisible}
        onCancel={() => setBuiltinModalVisible(false)}
        footer={null}
      >
        <List
          dataSource={builtinDatasets}
          renderItem={(item, index) => (
            <Card 
              size="small" 
              style={{ marginBottom: 12, cursor: 'pointer' }}
              hoverable
              onClick={() => handleLoadBuiltin(index)}
            >
              <List.Item.Meta
                title={<Text strong>{item.name}</Text>}
                description={item.description}
              />
            </Card>
          )}
        />
      </Modal>
    </>
  );
};

export default Sidebar;
