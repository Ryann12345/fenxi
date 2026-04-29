import { useState, useMemo } from 'react';
import { Card, Row, Col, Select, Empty, Button, Space, Tag, Tooltip, Dropdown, MenuProps } from 'antd';
import { DownloadOutlined, ReloadOutlined, ExpandOutlined, CompressOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { useAppContext } from '../../context/AppContext';
import { ChartData, DatasetInfo } from '../../types';
import { generateChartConfig } from '../../utils/llmUtils';

const { Option } = Select;

interface ChartCardsProps {
  charts?: ChartData[];
}

const ChartCards: React.FC<ChartCardsProps> = ({ charts = [] }) => {
  const { currentDataset, currentChat } = useAppContext();
  const [expandedChart, setExpandedChart] = useState<string | null>(null);
  const [chartTypeOverride, setChartTypeOverride] = useState<Record<string, string>>({});

  const allCharts = useMemo(() => {
    const chatCharts: ChartData[] = [];
    currentChat.forEach(msg => {
      if (msg.charts && msg.charts.length > 0) {
        chatCharts.push(...msg.charts);
      }
    });
    return [...charts, ...chatCharts];
  }, [charts, currentChat]);

  if (!currentDataset) {
    return (
      <Card>
        <Empty description="请先加载数据集" />
      </Card>
    );
  }

  if (allCharts.length === 0) {
    return (
      <Card title="图表卡片">
        <Empty
          description="暂无图表，开始AI对话后将自动生成推荐图表"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        />
      </Card>
    );
  }

  const handleDownloadChart = (chart: ChartData) => {
    const canvas = document.querySelector(`#chart-${chart.id} canvas`);
    if (canvas) {
      const link = document.createElement('a');
      link.download = `${chart.title}_${Date.now()}.png`;
      link.href = (canvas as HTMLCanvasElement).toDataURL();
      link.click();
    }
  };

  const chartMenu = (chart: ChartData): MenuProps['items'] => [
    {
      key: 'download',
      icon: <DownloadOutlined />,
      label: '下载图片',
      onClick: () => handleDownloadChart(chart)
    },
    {
      key: 'changeType',
      label: '切换图表类型',
      children: [
        { key: 'bar', label: '柱状图', onClick: () => setChartTypeOverride({ ...chartTypeOverride, [chart.id]: 'bar' }) },
        { key: 'line', label: '折线图', onClick: () => setChartTypeOverride({ ...chartTypeOverride, [chart.id]: 'line' }) },
        { key: 'pie', label: '饼图', onClick: () => setChartTypeOverride({ ...chartTypeOverride, [chart.id]: 'pie' }) },
        { key: 'area', label: '面积图', onClick: () => setChartTypeOverride({ ...chartTypeOverride, [chart.id]: 'area' }) },
        { key: 'scatter', label: '散点图', onClick: () => setChartTypeOverride({ ...chartTypeOverride, [chart.id]: 'scatter' }) },
      ]
    }
  ];

  const getActualChartType = (chart: ChartData): string => {
    return chartTypeOverride[chart.id] || chart.type;
  };

  const renderChart = (chart: ChartData, isExpanded: boolean) => {
    const actualType = getActualChartType(chart);
    const modifiedChart = { ...chart, type: actualType as ChartData['type'] };
    
    try {
      const config = generateChartConfig(modifiedChart, currentDataset.data, currentDataset.fields);
      const option = {
        ...config,
        backgroundColor: 'transparent',
        grid: {
          left: '3%',
          right: '4%',
          bottom: '3%',
          containLabel: true
        }
      };

      return (
        <ReactECharts
          option={option}
          style={{ height: isExpanded ? 500 : 300, width: '100%' }}
          opts={{ renderer: 'canvas' }}
        />
      );
    } catch (error) {
      return (
        <div style={{ textAlign: 'center', padding: 20, color: '#999' }}>
          图表渲染失败: {error instanceof Error ? error.message : '未知错误'}
        </div>
      );
    }
  };

  const expandedChartData = expandedChart ? allCharts.find(c => c.id === expandedChart) : null;

  return (
    <div>
      <Card 
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>图表卡片</span>
            <Tag color="blue">{allCharts.length} 个图表</Tag>
          </div>
        }
        extra={
          <Select
            placeholder="筛选图表类型"
            style={{ width: 150 }}
            allowClear
          >
            <Option value="bar">柱状图</Option>
            <Option value="line">折线图</Option>
            <Option value="pie">饼图</Option>
            <Option value="scatter">散点图</Option>
            <Option value="area">面积图</Option>
          </Select>
        }
      >
        {expandedChartData ? (
          <Card
            size="small"
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{expandedChartData.title}</span>
                <Tag>{getActualChartType(expandedChartData)}</Tag>
              </div>
            }
            extra={
              <Button 
                icon={<CompressOutlined />} 
                onClick={() => setExpandedChart(null)}
              >
                收起
              </Button>
            }
          >
            <p style={{ color: '#666', marginBottom: 16 }}>
              {expandedChartData.description}
            </p>
            <div id={`chart-${expandedChartData.id}`}>
              {renderChart(expandedChartData, true)}
            </div>
          </Card>
        ) : (
          <Row gutter={[16, 16]}>
            {allCharts.map((chart) => (
              <Col xs={24} md={12} lg={8} key={chart.id}>
                <Card
                  size="small"
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 14 }}>{chart.title}</span>
                      <Tag color="purple" style={{ fontSize: 10 }}>
                        {getActualChartType(chart)}
                      </Tag>
                    </div>
                  }
                  extra={
                    <Space size="small">
                      <Tooltip title="展开查看">
                        <Button
                          type="text"
                          icon={<ExpandOutlined />}
                          size="small"
                          onClick={() => setExpandedChart(chart.id)}
                        />
                      </Tooltip>
                      <Dropdown 
                        menu={{ items: chartMenu(chart) }}
                        trigger={['click']}
                      >
                        <Button type="text" icon={<ReloadOutlined />} size="small" />
                      </Dropdown>
                    </Space>
                  }
                  hoverable
                >
                  <div style={{ marginBottom: 8, fontSize: 12, color: '#666' }}>
                    {chart.description}
                  </div>
                  <div id={`chart-${chart.id}`}>
                    {renderChart(chart, false)}
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </Card>

      {!expandedChart && (
        <Card title="快速图表" style={{ marginTop: 16 }}>
          <QuickCharts dataset={currentDataset} />
        </Card>
      )}
    </div>
  );
};

const QuickCharts: React.FC<{ dataset: DatasetInfo }> = ({ dataset }) => {
  const [selectedX, setSelectedX] = useState<string>('');
  const [selectedY, setSelectedY] = useState<string>('');
  const [chartType, setChartType] = useState<string>('bar');

  const numericFields = dataset.fields.filter(f => f.type === 'number');
  const categoryFields = dataset.fields.filter(f => f.type === 'string' || f.type === 'date' || f.type === 'boolean');

  if (numericFields.length === 0) {
    return <Empty description="数据集中没有数值型字段，无法生成图表" />;
  }

  const handleGenerateChart = () => {
    if (!selectedX || !selectedY) return;
    
    const chartData: ChartData = {
      id: 'quick-' + Date.now(),
      type: chartType as ChartData['type'],
      title: `${selectedY} 按 ${selectedX} 统计`,
      description: `快速生成的 ${chartType} 图，展示 ${selectedX} 和 ${selectedY} 的关系`,
      config: {
        xAxis: selectedX,
        yAxis: selectedY,
        series: [],
        aggregation: 'sum'
      }
    };

    try {
      const config = generateChartConfig(chartData, dataset.data, dataset.fields);
      return (
        <ReactECharts
          option={{
            ...config,
            backgroundColor: 'transparent',
            grid: {
              left: '3%',
              right: '4%',
              bottom: '3%',
              containLabel: true
            }
          }}
          style={{ height: 300, width: '100%' }}
        />
      );
    } catch {
      return null;
    }
  };

  return (
    <div>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={6}>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 500 }}>X轴(分类)</label>
          <Select
            style={{ width: '100%' }}
            placeholder="选择字段"
            value={selectedX || undefined}
            onChange={setSelectedX}
            allowClear
          >
            {categoryFields.map(f => (
              <Option key={f.name} value={f.name}>{f.name}</Option>
            ))}
          </Select>
        </Col>
        <Col xs={24} sm={6}>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 500 }}>Y轴(数值)</label>
          <Select
            style={{ width: '100%' }}
            placeholder="选择字段"
            value={selectedY || undefined}
            onChange={setSelectedY}
            allowClear
          >
            {numericFields.map(f => (
              <Option key={f.name} value={f.name}>{f.name}</Option>
            ))}
          </Select>
        </Col>
        <Col xs={24} sm={6}>
          <label style={{ display: 'block', marginBottom: 4, fontWeight: 500 }}>图表类型</label>
          <Select
            style={{ width: '100%' }}
            value={chartType}
            onChange={setChartType}
          >
            <Option value="bar">柱状图</Option>
            <Option value="line">折线图</Option>
            <Option value="pie">饼图</Option>
            <Option value="area">面积图</Option>
            <Option value="scatter">散点图</Option>
          </Select>
        </Col>
      </Row>

      {selectedX && selectedY && (
        <div style={{ marginTop: 16 }}>
          {handleGenerateChart()}
        </div>
      )}
    </div>
  );
};

export default ChartCards;
