import { useState, useMemo } from 'react';
import { Card, Table, Tabs, Tag, Statistic, Row, Col, Tooltip, Alert, Typography } from 'antd';
import { InfoCircleOutlined, WarningOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useAppContext } from '../../context/AppContext';
import type { ColumnsType, TabsProps } from 'antd';
import { v4 as uuidv4 } from 'uuid';

const { Text } = Typography;

const DataPreview: React.FC = () => {
  const { currentDataset } = useAppContext();
  const [activeTab, setActiveTab] = useState('data');

  const tableDataWithId = useMemo(() => {
    if (!currentDataset) return [];
    return currentDataset.data.map((record) => ({
      ...record,
      _id: uuidv4()
    }));
  }, [currentDataset]);

  if (!currentDataset) {
    return (
      <Card>
        <Alert
          message="暂无数据"
          description="请先上传CSV文件或使用内置测试数据"
          type="info"
          showIcon
        />
      </Card>
    );
  }

  const columns: ColumnsType<Record<string, unknown>> = currentDataset.fields.map((field) => ({
    title: (
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {field.name}
        <Tag color={getFieldTypeColor(field.type)}>
          {getFieldTypeName(field.type)}
        </Tag>
        {field.missingCount > 0 && (
          <Tooltip title={`有 ${field.missingCount} 个缺失值 (${field.missingPercentage.toFixed(1)}%)`}>
            <WarningOutlined style={{ color: '#faad14' }} />
          </Tooltip>
        )}
      </div>
    ),
    dataIndex: field.name,
    key: field.name,
    width: 150,
    render: (value: unknown) => {
      if (value === null || value === undefined || value === '') {
        return <Tag color="default">空</Tag>;
      }
      return String(value);
    }
  }));

  const fieldColumns: ColumnsType<typeof currentDataset.fields[0]> = [
    {
      title: '字段名',
      dataIndex: 'name',
      key: 'name',
      render: (name, record) => (
        <div>
          <span style={{ fontWeight: 500 }}>{name}</span>
          <Tag color={getFieldTypeColor(record.type)} style={{ marginLeft: 8 }}>
            {getFieldTypeName(record.type)}
          </Tag>
        </div>
      )
    },
    {
      title: '缺失值',
      dataIndex: 'missingCount',
      key: 'missingCount',
      render: (count: number, record) => (
        <div>
          {count > 0 ? (
            <Tag color="orange">
              {count} ({record.missingPercentage.toFixed(1)}%)
            </Tag>
          ) : (
            <Tag color="green">0</Tag>
          )}
        </div>
      )
    },
    {
      title: '唯一值',
      dataIndex: 'uniqueCount',
      key: 'uniqueCount',
      render: (count: number, record) => (
        <Tag color="blue">
          {count} ({record.uniquePercentage.toFixed(1)}%)
        </Tag>
      )
    },
    {
      title: '统计信息',
      key: 'stats',
      render: (_, record) => {
        if (record.type === 'number') {
          return (
            <div>
              <Text type="secondary">范围: </Text>
              {record.min} ~ {record.max}
              <br />
              <Text type="secondary">均值: </Text>
              {record.mean?.toFixed(2)}
              <br />
              <Text type="secondary">中位数: </Text>
              {record.median?.toFixed(2)}
              {record.outliers && record.outliers.length > 0 && (
                <>
                  <br />
                  <Tag color="red">
                    <WarningOutlined /> {record.outliers.length} 个异常值
                  </Tag>
                </>
              )}
            </div>
          );
        }
        return (
          <div>
            <Text type="secondary">示例: </Text>
            {record.sampleValues.slice(0, 3).join(', ')}
          </div>
        );
      }
    }
  ];

  const tabItems: TabsProps['items'] = [
    {
      key: 'data',
      label: '数据预览',
      children: (
        <>
          <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
            <Col span={6}>
              <Statistic
                title="数据集名称"
                value={currentDataset.name}
                prefix={<InfoCircleOutlined />}
                valueStyle={{ fontSize: 16 }}
              />
            </Col>
            <Col span={6}>
              <Statistic
                title="数据来源"
                value={currentDataset.source === 'builtin' ? '内置数据' : '上传文件'}
                prefix={<CheckCircleOutlined />}
                valueStyle={{ fontSize: 16 }}
              />
            </Col>
            <Col span={6}>
              <Statistic
                title="数据行数"
                value={currentDataset.rowCount}
                suffix="行"
              />
            </Col>
            <Col span={6}>
              <Statistic
                title="字段数量"
                value={currentDataset.columnCount}
                suffix="个"
              />
            </Col>
          </Row>

          <Table
            columns={columns}
            dataSource={tableDataWithId}
            rowKey="_id"
            scroll={{ x: 'max-content', y: 400 }}
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条数据`
            }}
            size="small"
          />
        </>
      )
    },
    {
      key: 'fields',
      label: '字段分析',
      children: (
        <Table
          columns={fieldColumns}
          dataSource={currentDataset.fields}
          rowKey="name"
          pagination={false}
        />
      )
    },
    {
      key: 'quality',
      label: '数据质量',
      children: <DataQualityReport dataset={currentDataset} />
    }
  ];

  return (
    <Card>
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={tabItems}
      />
    </Card>
  );
};

const DataQualityReport: React.FC<{ dataset: ReturnType<typeof useAppContext>['currentDataset'] }> = ({ dataset }) => {
  if (!dataset) return null;

  const fieldsWithMissing = dataset.fields.filter(f => f.missingCount > 0);
  const fieldsWithOutliers = dataset.fields.filter(f => f.outliers && f.outliers.length > 0);
  const totalMissing = fieldsWithMissing.reduce((sum, f) => sum + f.missingCount, 0);
  const totalOutliers = fieldsWithOutliers.reduce((sum, f) => sum + (f.outliers?.length || 0), 0);

  return (
    <div>
      <Row gutter={[16, 16]}>
        <Col span={12}>
          <Card title="缺失值报告" size="small">
            {fieldsWithMissing.length === 0 ? (
              <Alert
                message="数据质量良好"
                description="所有字段都没有缺失值"
                type="success"
                showIcon
              />
            ) : (
              <div>
                <Alert
                  message={`发现 ${fieldsWithMissing.length} 个字段存在缺失值，共 ${totalMissing} 条`}
                  type="warning"
                  showIcon
                  style={{ marginBottom: 16 }}
                />
                <Table
                  columns={[
                    { title: '字段名', dataIndex: 'name', key: 'name' },
                    { title: '缺失数量', dataIndex: 'missingCount', key: 'missingCount' },
                    { title: '缺失比例', dataIndex: 'missingPercentage', key: 'missingPercentage', render: (v: number) => `${v.toFixed(2)}%` },
                    { title: '建议', key: 'suggestion', render: () => (
                      <Tag color="blue">考虑填充或删除</Tag>
                    )}
                  ]}
                  dataSource={fieldsWithMissing}
                  rowKey="name"
                  pagination={false}
                  size="small"
                />
              </div>
            )}
          </Card>
        </Col>

        <Col span={12}>
          <Card title="异常值报告" size="small">
            {fieldsWithOutliers.length === 0 ? (
              <Alert
                message="数据质量良好"
                description="数值型字段未检测到明显异常值"
                type="success"
                showIcon
              />
            ) : (
              <div>
                <Alert
                  message={`发现 ${fieldsWithOutliers.length} 个字段存在异常值，共 ${totalOutliers} 条`}
                  type="error"
                  showIcon
                  style={{ marginBottom: 16 }}
                />
                <Table
                  columns={[
                    { title: '字段名', dataIndex: 'name', key: 'name' },
                    { title: '异常数量', dataIndex: 'outliers', key: 'outliers', render: (v: number[] | undefined) => v?.length || 0 },
                    { title: '异常值示例', dataIndex: 'outliers', key: 'sample', render: (v: number[] | undefined) => (
                      <Tag color="red">
                        {v?.slice(0, 3).join(', ')}{v && v.length > 3 ? '...' : ''}
                      </Tag>
                    )},
                    { title: '影响行', dataIndex: 'outlierIndices', key: 'indices', render: (v: number[] | undefined) => (
                      <Tooltip title={`影响行号: ${v?.join(', ') || '无'}`}>
                        <Tag color="orange">{v?.length || 0} 行</Tag>
                      </Tooltip>
                    )}
                  ]}
                  dataSource={fieldsWithOutliers}
                  rowKey="name"
                  pagination={false}
                  size="small"
                />
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

const getFieldTypeColor = (type: string): string => {
  switch (type) {
    case 'number': return 'blue';
    case 'date': return 'purple';
    case 'boolean': return 'green';
    default: return 'default';
  }
};

const getFieldTypeName = (type: string): string => {
  switch (type) {
    case 'number': return '数值';
    case 'date': return '日期';
    case 'boolean': return '布尔';
    default: return '文本';
  }
};

export default DataPreview;
