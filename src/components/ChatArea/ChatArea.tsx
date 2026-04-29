import { useState, useRef, useEffect } from 'react';
import { Card, Input, Button, Spin, Empty, message, Tag, Space, Divider, Typography, Tooltip, Dropdown, MenuProps } from 'antd';
import {
  SendOutlined,
  ClearOutlined,
  SaveOutlined,
  BulbOutlined,
  DownloadOutlined,
  RobotOutlined,
  UserOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import { useAppContext } from '../../context/AppContext';
import { callLLM, validateLLMConfig } from '../../utils/llmUtils';
import { ChatMessage } from '../../types';
import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';

const { TextArea } = Input;
const { Text, Title } = Typography;

const quickQuestions = [
  '分析这个数据集的基本统计信息',
  '找出数据中的异常值并解释',
  '分析各字段之间的相关性',
  '生成销售趋势分析报告',
  '对数据进行可视化建议'
];

const ChatArea: React.FC = () => {
  const {
    currentDataset,
    llmConfig,
    currentChat,
    addMessage,
    clearChat,
    saveChatHistory,
    setLoading,
    isLoading,
    error
  } = useAppContext();

  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentChat]);

  const handleSend = async () => {
    if (!inputValue.trim()) {
      message.warning('请输入问题');
      return;
    }

    if (!currentDataset) {
      message.error('请先加载数据集');
      return;
    }

    if (!validateLLMConfig(llmConfig)) {
      message.error('请先配置AI模型参数');
      return;
    }

    const userMessage: ChatMessage = {
      id: uuidv4(),
      role: 'user',
      content: inputValue.trim(),
      timestamp: Date.now()
    };

    addMessage(userMessage);
    setInputValue('');
    setLoading(true);

    try {
      const response = await callLLM(llmConfig, currentChat, currentDataset);
      
      const assistantMessage: ChatMessage = {
        id: uuidv4(),
        role: 'assistant',
        content: response.text,
        timestamp: Date.now(),
        charts: response.charts,
        insights: response.insights
      };

      addMessage(assistantMessage);
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'AI分析失败');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickQuestion = (question: string) => {
    setInputValue(question);
  };

  const handleClearChat = () => {
    clearChat();
    message.success('对话已清空');
  };

  const handleSaveHistory = () => {
    saveChatHistory();
    message.success('对话已保存到历史记录');
  };

  const handleExportReport = () => {
    if (currentChat.length === 0) {
      message.warning('没有可导出的内容');
      return;
    }
    exportReport(currentChat, currentDataset?.name || '未命名');
  };

  const exportReport = (messages: ChatMessage[], datasetName: string) => {
    let reportContent = `# AI数据分析报告\n\n`;
    reportContent += `**数据集**: ${datasetName}\n`;
    reportContent += `**生成时间**: ${dayjs().format('YYYY-MM-DD HH:mm:ss')}\n\n`;
    reportContent += `---\n\n`;

    messages.forEach((msg, index) => {
      if (msg.role === 'user') {
        reportContent += `## 问题 ${Math.floor(index / 2) + 1}\n\n`;
        reportContent += `**用户**: ${msg.content}\n\n`;
      } else {
        reportContent += `**AI分析**:\n\n`;
        reportContent += `${msg.content}\n\n`;

        if (msg.insights && msg.insights.length > 0) {
          reportContent += `### 数据洞察\n\n`;
          msg.insights.forEach(insight => {
            reportContent += `- **${insight.title}** (${insight.type}): ${insight.description}\n`;
          });
          reportContent += `\n`;
        }

        if (msg.charts && msg.charts.length > 0) {
          reportContent += `### 推荐图表\n\n`;
          msg.charts.forEach(chart => {
            reportContent += `- **${chart.title}** (${chart.type}): ${chart.description}\n`;
          });
          reportContent += `\n`;
        }

        reportContent += `---\n\n`;
      }
    });

    const blob = new Blob([reportContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `数据分析报告_${dayjs().format('YYYYMMDD_HHmmss')}.md`;
    link.click();
    URL.revokeObjectURL(url);

    message.success('报告已导出');
  };

  const headerMenu: MenuProps['items'] = [
    {
      key: 'clear',
      icon: <ClearOutlined />,
      label: '清空对话',
      onClick: handleClearChat
    },
    {
      key: 'save',
      icon: <SaveOutlined />,
      label: '保存历史',
      onClick: handleSaveHistory
    },
    {
      key: 'export',
      icon: <DownloadOutlined />,
      label: '导出报告',
      onClick: handleExportReport
    }
  ];

  if (!currentDataset) {
    return (
      <Card>
        <Empty
          description="请先加载数据集"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </Card>
    );
  }

  return (
    <Card
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BulbOutlined style={{ color: '#1890ff' }} />
          <span>智能问答</span>
          <Tag color="blue">{currentDataset.name}</Tag>
        </div>
      }
      extra={
        <Dropdown menu={{ items: headerMenu }} trigger={['click']}>
          <Button type="text" icon={<ReloadOutlined />}>
            操作
          </Button>
        </Dropdown>
      }
      style={{ height: '100%', display: 'flex', flexDirection: 'column' }}
      styles={{ body: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' } }}
    >
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          marginBottom: 16,
          paddingRight: 8
        }}
      >
        {currentChat.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <RobotOutlined style={{ fontSize: 48, color: '#1890ff', marginBottom: 16 }} />
            <Title level={4}>开始智能分析</Title>
            <Text type="secondary">
              请输入问题，AI将基于您的数据进行智能分析
            </Text>
            <Divider>快速开始</Divider>
            <Space wrap>
              {quickQuestions.map((q, index) => (
                <Button
                  key={index}
                  onClick={() => handleQuickQuestion(q)}
                  style={{ maxWidth: 200 }}
                >
                  {q}
                </Button>
              ))}
            </Space>
          </div>
        ) : (
          <div>
            {currentChat.map((message) => (
              <div
                key={message.id}
                style={{
                  marginBottom: 16,
                  display: 'flex',
                  flexDirection: message.role === 'user' ? 'row-reverse' : 'row',
                  gap: 12
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    backgroundColor: message.role === 'user' ? '#1890ff' : '#52c41a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}
                >
                  {message.role === 'user' ? (
                    <UserOutlined style={{ color: '#fff' }} />
                  ) : (
                    <RobotOutlined style={{ color: '#fff' }} />
                  )}
                </div>
                <div
                  style={{
                    maxWidth: '80%',
                    backgroundColor: message.role === 'user' ? '#1890ff' : '#f5f5f5',
                    color: message.role === 'user' ? '#fff' : '#333',
                    padding: '12px 16px',
                    borderRadius: message.role === 'user' ? '12px 12px 0 12px' : '12px 12px 12px 0',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word'
                  }}
                >
                  <div style={{ marginBottom: message.role === 'assistant' ? 8 : 0 }}>
                    {message.content}
                  </div>

                  {message.role === 'assistant' && message.insights && message.insights.length > 0 && (
                    <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(0,0,0,0.1)' }}>
                      <Text strong>数据洞察:</Text>
                      <Space direction="vertical" style={{ width: '100%', marginTop: 8 }}>
                        {message.insights.map((insight) => (
                          <Tag
                            key={insight.id}
                            color={
                              insight.severity === 'high' ? 'red' :
                              insight.severity === 'medium' ? 'orange' : 'blue'
                            }
                            style={{ margin: 0, height: 'auto', padding: '8px 12px' }}
                          >
                            <Tooltip title={insight.description}>
                              <strong>{insight.title}</strong>
                              <Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>
                                ({insight.type})
                              </Text>
                            </Tooltip>
                          </Tag>
                        ))}
                      </Space>
                    </div>
                  )}

                  {message.role === 'assistant' && message.charts && message.charts.length > 0 && (
                    <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(0,0,0,0.1)' }}>
                      <Text strong>推荐图表:</Text>
                      <Space wrap style={{ marginTop: 8 }}>
                        {message.charts.map((chart) => (
                          <Tag key={chart.id} color="purple">
                            {chart.title} ({chart.type})
                          </Tag>
                        ))}
                      </Space>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isLoading && (
              <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    backgroundColor: '#52c41a',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <RobotOutlined style={{ color: '#fff' }} />
                </div>
                <div style={{ backgroundColor: '#f5f5f5', padding: '12px 16px', borderRadius: '12px 12px 12px 0' }}>
                  <Spin size="small" />
                  <span style={{ marginLeft: 8 }}>AI正在分析数据...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <Divider style={{ margin: '12px 0' }} />

      <div>
        <div style={{ marginBottom: 8 }}>
          {currentChat.length === 0 && (
            <Space wrap>
              {quickQuestions.slice(0, 3).map((q, index) => (
                <Tag
                  key={index}
                  style={{ cursor: 'pointer' }}
                  onClick={() => handleQuickQuestion(q)}
                >
                  {q}
                </Tag>
              ))}
            </Space>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <TextArea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="输入您的问题，例如：分析销售趋势、找出异常值、预测下月销售额..."
            autoSize={{ minRows: 2, maxRows: 4 }}
            onPressEnter={(e) => {
              if (!e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            disabled={isLoading}
            style={{ flex: 1 }}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={handleSend}
            loading={isLoading}
            disabled={!inputValue.trim()}
            size="large"
          >
            发送
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default ChatArea;
