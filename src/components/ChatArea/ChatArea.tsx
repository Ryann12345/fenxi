import { useState, useRef, useEffect } from 'react';
import {
  Card,
  Input,
  Button,
  Spin,
  Empty,
  Tag,
  Space,
  Divider,
  Typography,
  Tooltip,
  Dropdown,
  MenuProps,
  Row,
  Col,
  Statistic,
  Alert,
  App
} from 'antd';
import {
  SendOutlined,
  ClearOutlined,
  SaveOutlined,
  BulbOutlined,
  DownloadOutlined,
  RobotOutlined,
  UserOutlined,
  ReloadOutlined,
  SettingOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  InfoCircleOutlined,
  DatabaseOutlined,
  BarChartOutlined,
  ExpandOutlined
} from '@ant-design/icons';
import { useAppContext } from '../../context/AppContext';
import { callLLM, validateLLMConfig, generateChartConfig } from '../../utils/llmUtils';
import { ChatMessage, ChartData } from '../../types';
import { v4 as uuidv4 } from 'uuid';
import dayjs from 'dayjs';
import ReactECharts from 'echarts-for-react';
import LLMConfig from '../LLMConfig/LLMConfig';

const { TextArea } = Input;
const { Text, Title, Paragraph } = Typography;

const quickQuestions = [
  '分析这个数据集的基本统计信息',
  '找出数据中的异常值并解释',
  '分析各字段之间的相关性',
  '生成销售趋势分析报告',
  '对数据进行可视化建议'
];

const ChatArea: React.FC = () => {
  const { message } = App.useApp();
  const {
    currentDataset,
    llmConfig,
    currentChat,
    addMessage,
    clearChat,
    saveChatHistory,
    setLoading,
    isLoading
  } = useAppContext();

  const [inputValue, setInputValue] = useState('');
  const [configModalVisible, setConfigModalVisible] = useState(false);
  const [expandedChart, setExpandedChart] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isConfigured = validateLLMConfig(llmConfig);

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

    if (!isConfigured) {
      message.error('请先配置AI模型参数');
      setConfigModalVisible(true);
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

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'trend': return <BarChartOutlined />;
      case 'anomaly': return <WarningOutlined />;
      case 'outlier': return <WarningOutlined />;
      case 'correlation': return <InfoCircleOutlined />;
      default: return <InfoCircleOutlined />;
    }
  };

  const getInsightColor = (severity?: string) => {
    switch (severity) {
      case 'high': return 'red';
      case 'medium': return 'orange';
      default: return 'blue';
    }
  };

  if (!currentDataset) {
    return (
      <Card>
        <Empty
          description={
            <div>
              <Title level={4}>暂无数据</Title>
              <Paragraph type="secondary">
                请从左侧面板上传 CSV 文件或使用内置测试数据开始分析
              </Paragraph>
            </div>
          }
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </Card>
    );
  }

  const lastAssistantMessage = currentChat.filter(m => m.role === 'assistant').slice(-1)[0];
  const hasCharts = lastAssistantMessage?.charts && lastAssistantMessage.charts.length > 0;
  const hasInsights = lastAssistantMessage?.insights && lastAssistantMessage.insights.length > 0;

  return (
    <>
      <Row gutter={[16, 16]}>
        {!isConfigured && (
          <Col span={24}>
            <Alert
              message="AI模型未配置"
              description={
                <Space>
                  <span>请先配置 API Key、Base URL 和模型名称，才能使用智能问答功能</span>
                  <Button 
                    type="link" 
                    size="small" 
                    icon={<SettingOutlined />}
                    onClick={() => setConfigModalVisible(true)}
                  >
                    立即配置
                  </Button>
                </Space>
              }
              type="warning"
              showIcon
              action={
                <Button 
                  type="primary" 
                  size="small" 
                  icon={<SettingOutlined />}
                  onClick={() => setConfigModalVisible(true)}
                >
                  配置模型
                </Button>
              }
            />
          </Col>
        )}

        {isConfigured && (
          <Col span={24}>
            <Alert
              message={
                <Space>
                  <CheckCircleOutlined style={{ color: '#52c41a' }} />
                  <span>AI模型已配置</span>
                  <Tag color="green">{llmConfig.modelName}</Tag>
                </Space>
              }
              type="success"
              showIcon={false}
              action={
                <Button 
                  type="link" 
                  size="small"
                  onClick={() => setConfigModalVisible(true)}
                >
                  修改配置
                </Button>
              }
            />
          </Col>
        )}

        <Col span={24}>
          <Card size="small">
            <Row gutter={[16, 0]}>
              <Col flex="auto">
                <Statistic
                  title="数据集"
                  value={currentDataset.name}
                  prefix={<DatabaseOutlined style={{ color: '#1890ff' }} />}
                  valueStyle={{ fontSize: 16, fontWeight: 600 }}
                />
              </Col>
              <Col flex="none">
                <Statistic
                  title="行数"
                  value={currentDataset.rowCount}
                  suffix="行"
                  valueStyle={{ fontSize: 16, fontWeight: 600 }}
                />
              </Col>
              <Col flex="none">
                <Statistic
                  title="列数"
                  value={currentDataset.columnCount}
                  suffix="列"
                  valueStyle={{ fontSize: 16, fontWeight: 600 }}
                />
              </Col>
              <Col flex="none">
                <Statistic
                  title="对话"
                  value={Math.floor(currentChat.length / 2)}
                  suffix="轮"
                  valueStyle={{ fontSize: 16, fontWeight: 600 }}
                />
              </Col>
            </Row>
          </Card>
        </Col>

        {hasInsights && (
          <Col span={24}>
            <Card
              size="small"
              title={
                <Space>
                  <BulbOutlined style={{ color: '#faad14' }} />
                  <span>数据洞察</span>
                </Space>
              }
            >
              <Row gutter={[12, 12]}>
                {lastAssistantMessage.insights?.map((insight) => (
                  <Col xs={24} sm={12} md={8} key={insight.id}>
                    <Card
                      size="small"
                      style={{
                        borderLeft: `3px solid ${
                          insight.severity === 'high' ? '#ff4d4f' :
                          insight.severity === 'medium' ? '#faad14' : '#1890ff'
                        }`
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                        <div style={{
                          width: 32,
                          height: 32,
                          borderRadius: 6,
                          backgroundColor: insight.severity === 'high' ? 'rgba(255,77,79,0.1)' :
                            insight.severity === 'medium' ? 'rgba(250,173,20,0.1)' : 'rgba(24,144,255,0.1)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}>
                          {getInsightIcon(insight.type)}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <Text strong style={{ display: 'block' }}>
                            {insight.title}
                          </Text>
                          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>
                            {insight.description}
                          </Text>
                          <Tag color={getInsightColor(insight.severity)} style={{ marginTop: 8 }}>
                            {insight.type}
                          </Tag>
                        </div>
                      </div>
                    </Card>
                  </Col>
                ))}
              </Row>
            </Card>
          </Col>
        )}

        {hasCharts && (
          <Col span={24}>
            <Card
              size="small"
              title={
                <Space>
                  <BarChartOutlined style={{ color: '#722ed1' }} />
                  <span>推荐图表</span>
                </Space>
              }
            >
              <Row gutter={[16, 16]}>
                {lastAssistantMessage.charts?.map((chart) => (
                  <Col xs={24} sm={12} lg={8} key={chart.id}>
                    <Card
                      size="small"
                      title={
                        <Tooltip title={chart.description}>
                          <Space>
                            <Text strong>{chart.title}</Text>
                            <Tag color="purple">{chart.type}</Tag>
                          </Space>
                        </Tooltip>
                      }
                      extra={
                        <Button
                          type="text"
                          size="small"
                          icon={expandedChart === chart.id ? <ReloadOutlined /> : <ExpandOutlined />}
                          onClick={() => setExpandedChart(expandedChart === chart.id ? null : chart.id)}
                        />
                      }
                      hoverable
                    >
                      <ChartPreview chart={chart} expanded={expandedChart === chart.id} />
                    </Card>
                  </Col>
                ))}
              </Row>
            </Card>
          </Col>
        )}

        <Col span={24}>
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BulbOutlined style={{ color: '#1890ff' }} />
                <span>智能问答</span>
                {currentChat.length > 0 && (
                  <Tag color="blue">{Math.floor(currentChat.length / 2)} 轮对话</Tag>
                )}
              </div>
            }
            extra={
              <Dropdown menu={{ items: headerMenu }} trigger={['click']}>
                <Button type="text" icon={<ReloadOutlined />}>
                  操作
                </Button>
              </Dropdown>
            }
            style={{ minHeight: 400 }}
            styles={{
              body: {
                display: 'flex',
                flexDirection: 'column',
                height: 'calc(100vh - 500px)',
                minHeight: 300
              }
            }}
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
                <div style={{ textAlign: 'center', padding: '24px 0' }}>
                  <RobotOutlined style={{ fontSize: 48, color: '#1890ff', marginBottom: 16 }} />
                  <Title level={4} style={{ marginBottom: 8 }}>开始智能分析</Title>
                  <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>
                    请输入问题，AI将基于您的数据进行智能分析
                  </Text>
                  
                  <Divider style={{ margin: '16px 0' }}>快速开始</Divider>
                  
                  <Space wrap>
                    {quickQuestions.map((q, index) => (
                      <Button
                        key={index}
                        onClick={() => handleQuickQuestion(q)}
                        style={{ maxWidth: 280 }}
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
                          maxWidth: '85%',
                          backgroundColor: message.role === 'user' ? '#1890ff' : '#f5f5f5',
                          color: message.role === 'user' ? '#fff' : '#333',
                          padding: '12px 16px',
                          borderRadius: message.role === 'user' ? '12px 12px 0 12px' : '12px 12px 12px 0',
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word'
                        }}
                      >
                        <div>{message.content}</div>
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

            <Divider style={{ margin: '8px 0' }} />

            <div>
              <div style={{ marginBottom: 8 }}>
                {currentChat.length === 0 && (
                  <Space wrap>
                    {quickQuestions.slice(0, 4).map((q, index) => (
                      <Tag
                        key={index}
                        color="blue"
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
                  placeholder={isConfigured 
                    ? "输入您的问题，例如：分析销售趋势、找出异常值、预测下月销售额..."
                    : "请先配置AI模型参数"
                  }
                  autoSize={{ minRows: 2, maxRows: 4 }}
                  onPressEnter={(e) => {
                    if (!e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  disabled={isLoading || !isConfigured}
                  style={{ flex: 1 }}
                />
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  onClick={handleSend}
                  loading={isLoading}
                  disabled={!inputValue.trim() || !isConfigured}
                  size="large"
                >
                  发送
                </Button>
              </div>
            </div>
          </Card>
        </Col>
      </Row>

      <LLMConfig
        visible={configModalVisible}
        onClose={() => setConfigModalVisible(false)}
      />
    </>
  );
};

const ChartPreview: React.FC<{ chart: ChartData; expanded: boolean }> = ({ chart, expanded }) => {
  const { currentDataset } = useAppContext();

  if (!currentDataset) {
    return (
      <Empty description="无数据" image={Empty.PRESENTED_IMAGE_SIMPLE} />
    );
  }

  try {
    const config = generateChartConfig(chart, currentDataset.data, currentDataset.fields);
    const option = {
      ...config,
      backgroundColor: 'transparent',
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true
      }
    };

    return (
      <ReactECharts
        option={option}
        style={{ height: expanded ? 300 : 200, width: '100%' }}
        opts={{ renderer: 'canvas' }}
      />
    );
  } catch (error) {
    return (
      <Empty 
        description="图表渲染失败" 
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        style={{ height: 200 }}
      />
    );
  }
};

export default ChatArea;
