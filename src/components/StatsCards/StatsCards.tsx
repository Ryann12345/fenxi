import { Card, Row, Col, Statistic, Tag, Tooltip } from 'antd';
import { DatabaseOutlined, BarChartOutlined, WarningOutlined, HistoryOutlined } from '@ant-design/icons';
import { useAppContext } from '../../context/AppContext';
import dayjs from 'dayjs';

const StatsCards: React.FC = () => {
  const { currentDataset, datasets, chatHistory } = useAppContext();

  const totalRows = currentDataset?.rowCount || 0;
  const totalColumns = currentDataset?.columnCount || 0;
  
  const missingFields = currentDataset?.fields.filter(f => f.missingCount > 0) || [];
  const totalMissingValues = missingFields.reduce((sum, f) => sum + f.missingCount, 0);
  
  const outlierFields = currentDataset?.fields.filter(f => f.outliers && f.outliers.length > 0) || [];
  const totalOutliers = outlierFields.reduce((sum, f) => sum + (f.outliers?.length || 0), 0);

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
      <Col xs={24} sm={12} md={6}>
        <Card variant="borderless" style={{ borderRadius: 12, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
          <Statistic
            title={<span style={{ color: 'rgba(255,255,255,0.85)' }}>数据行数</span>}
            value={totalRows}
            prefix={<DatabaseOutlined style={{ color: 'rgba(255,255,255,0.85)' }} />}
            valueStyle={{ color: '#fff', fontWeight: 600 }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} md={6}>
        <Card variant="borderless" style={{ borderRadius: 12, background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)' }}>
          <Statistic
            title={<span style={{ color: 'rgba(255,255,255,0.85)' }}>字段数量</span>}
            value={totalColumns}
            prefix={<BarChartOutlined style={{ color: 'rgba(255,255,255,0.85)' }} />}
            valueStyle={{ color: '#fff', fontWeight: 600 }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} md={6}>
        <Card variant="borderless" style={{ borderRadius: 12, background: totalMissingValues > 0 ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' : 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' }}>
          <Statistic
            title={
              <span style={{ color: totalMissingValues > 0 ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.65)' }}>
                缺失值
                {missingFields.length > 0 && (
                  <Tooltip title={`涉及 ${missingFields.length} 个字段`}>
                    <Tag color="orange" style={{ marginLeft: 8 }}>{missingFields.length}个字段</Tag>
                  </Tooltip>
                )}
              </span>
            }
            value={totalMissingValues}
            prefix={<WarningOutlined style={{ color: totalMissingValues > 0 ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.45)' }} />}
            valueStyle={{ color: totalMissingValues > 0 ? '#fff' : 'rgba(0,0,0,0.85)', fontWeight: 600 }}
          />
        </Card>
      </Col>
      <Col xs={24} sm={12} md={6}>
        <Card variant="borderless" style={{ borderRadius: 12, background: totalOutliers > 0 ? 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)' : 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)' }}>
          <Statistic
            title={
              <span style={{ color: totalOutliers > 0 ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.65)' }}>
                异常值
                {outlierFields.length > 0 && (
                  <Tooltip title={`涉及 ${outlierFields.length} 个字段`}>
                    <Tag color="red" style={{ marginLeft: 8 }}>{outlierFields.length}个字段</Tag>
                  </Tooltip>
                )}
              </span>
            }
            value={totalOutliers}
            prefix={<HistoryOutlined style={{ color: totalOutliers > 0 ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.45)' }} />}
            valueStyle={{ color: totalOutliers > 0 ? '#fff' : 'rgba(0,0,0,0.85)', fontWeight: 600 }}
          />
        </Card>
      </Col>
    </Row>
  );
};

export default StatsCards;
