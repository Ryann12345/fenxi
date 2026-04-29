import Papa from 'papaparse';
import { v4 as uuidv4 } from 'uuid';
import { DataField, DatasetInfo } from '../types';

export const parseCSV = (file: File): Promise<DatasetInfo> => {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data as Record<string, unknown>[];
        const fields = analyzeFields(data);
        
        const dataset: DatasetInfo = {
          id: uuidv4(),
          name: file.name.replace('.csv', ''),
          source: 'upload',
          rowCount: data.length,
          columnCount: fields.length,
          fields,
          data,
          createdAt: Date.now()
        };
        
        resolve(dataset);
      },
      error: (error) => {
        reject(error);
      }
    });
  });
};

export const analyzeFields = (data: Record<string, unknown>[]): DataField[] => {
  if (data.length === 0) return [];
  
  const fields: DataField[] = [];
  const headers = Object.keys(data[0]);
  
  headers.forEach(header => {
    const values = data.map(row => row[header]);
    const nonNullValues = values.filter(v => v !== null && v !== undefined && v !== '');
    
    const type = inferFieldType(nonNullValues);
    const missingCount = values.length - nonNullValues.length;
    const uniqueValues = new Set(nonNullValues.map(v => String(v)));
    
    const field: DataField = {
      name: header,
      type,
      sampleValues: nonNullValues.slice(0, 5).map(v => String(v)),
      missingCount,
      missingPercentage: (missingCount / values.length) * 100,
      uniqueCount: uniqueValues.size,
      uniquePercentage: (uniqueValues.size / nonNullValues.length) * 100
    };
    
    if (type === 'number') {
      const numericValues = nonNullValues.map(v => Number(v)).filter(v => !isNaN(v));
      if (numericValues.length > 0) {
        field.min = Math.min(...numericValues);
        field.max = Math.max(...numericValues);
        field.mean = numericValues.reduce((a, b) => a + b, 0) / numericValues.length;
        field.median = getMedian(numericValues);
        field.outliers = detectOutliers(numericValues);
        field.outlierIndices = getOutlierIndices(values as (number | string | null)[], field.outliers);
      }
    }
    
    fields.push(field);
  });
  
  return fields;
};

export const inferFieldType = (values: unknown[]): DataField['type'] => {
  if (values.length === 0) return 'string';
  
  const sampleValues = values.slice(0, Math.min(100, values.length));
  
  const stringCount = sampleValues.filter(v => typeof v === 'string').length;
  const numberCount = sampleValues.filter(v => typeof v === 'number' || !isNaN(Number(v))).length;
  const booleanCount = sampleValues.filter(v => 
    v === true || v === false || 
    String(v).toLowerCase() === 'true' || 
    String(v).toLowerCase() === 'false' ||
    String(v).toLowerCase() === 'yes' ||
    String(v).toLowerCase() === 'no'
  ).length;
  
  const dateCount = sampleValues.filter(v => {
    const str = String(v);
    return !isNaN(Date.parse(str)) && 
           (str.includes('-') || str.includes('/') || str.includes('年') || str.includes('月'));
  }).length;
  
  if (dateCount > numberCount * 0.5 && dateCount > sampleValues.length * 0.3) {
    return 'date';
  }
  
  if (numberCount > stringCount * 0.7 && numberCount > sampleValues.length * 0.5) {
    return 'number';
  }
  
  if (booleanCount > sampleValues.length * 0.5) {
    return 'boolean';
  }
  
  return 'string';
};

export const getMedian = (numbers: number[]): number => {
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

export const detectOutliers = (numbers: number[]): number[] => {
  if (numbers.length < 4) return [];
  
  const sorted = [...numbers].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  
  return numbers.filter(v => v < lowerBound || v > upperBound);
};

export const getOutlierIndices = (values: (number | string | null)[], outliers: number[]): number[] => {
  const indices: number[] = [];
  values.forEach((v, i) => {
    const num = Number(v);
    if (!isNaN(num) && outliers.includes(num)) {
      indices.push(i);
    }
  });
  return [...new Set(indices)];
};

export const builtinDatasets: { name: string; description: string; getData: () => Record<string, unknown>[] }[] = [
  {
    name: '销售数据分析',
    description: '包含销售额、利润、地区、产品类别等字段的销售数据集',
    getData: () => [
      { 月份: '2024-01', 地区: '华东', 产品类别: '电子产品', 销售额: 125000, 利润: 25000, 订单数: 156, 客单价: 801 },
      { 月份: '2024-01', 地区: '华北', 产品类别: '电子产品', 销售额: 98000, 利润: 19600, 订单数: 132, 客单价: 742 },
      { 月份: '2024-01', 地区: '华南', 产品类别: '电子产品', 销售额: 87000, 利润: 17400, 订单数: 115, 客单价: 756 },
      { 月份: '2024-01', 地区: '华东', 产品类别: '服装', 销售额: 65000, 利润: 19500, 订单数: 234, 客单价: 277 },
      { 月份: '2024-01', 地区: '华北', 产品类别: '服装', 销售额: 52000, 利润: 15600, 订单数: 198, 客单价: 262 },
      { 月份: '2024-02', 地区: '华东', 产品类别: '电子产品', 销售额: 138000, 利润: 27600, 订单数: 172, 客单价: 802 },
      { 月份: '2024-02', 地区: '华北', 产品类别: '电子产品', 销售额: 105000, 利润: 21000, 订单数: 145, 客单价: 724 },
      { 月份: '2024-02', 地区: '华南', 产品类别: '电子产品', 销售额: 92000, 利润: 18400, 订单数: 123, 客单价: 748 },
      { 月份: '2024-02', 地区: '华东', 产品类别: '服装', 销售额: 72000, 利润: 21600, 订单数: 256, 客单价: 281 },
      { 月份: '2024-02', 地区: '华北', 产品类别: '服装', 销售额: 58000, 利润: 17400, 订单数: 210, 客单价: 276 },
      { 月份: '2024-03', 地区: '华东', 产品类别: '电子产品', 销售额: 156000, 利润: 31200, 订单数: 195, 客单价: 800 },
      { 月份: '2024-03', 地区: '华北', 产品类别: '电子产品', 销售额: 112000, 利润: 22400, 订单数: 158, 客单价: 708 },
      { 月份: '2024-03', 地区: '华南', 产品类别: '电子产品', 销售额: 98000, 利润: 19600, 订单数: 132, 客单价: 742 },
      { 月份: '2024-03', 地区: '华东', 产品类别: '服装', 销售额: 85000, 利润: 25500, 订单数: 298, 客单价: 285 },
      { 月份: '2024-03', 地区: '华北', 产品类别: '服装', 销售额: 62000, 利润: 18600, 订单数: 225, 客单价: 275 },
    ]
  },
  {
    name: '客户行为分析',
    description: '包含客户活跃度、消费频次、满意度等字段的客户数据集',
    getData: () => [
      { 客户ID: 'C001', 年龄段: '25-34', 性别: '男', 会员等级: '白金', 消费金额: 15680, 消费频次: 24, 最近消费天数: 5, 满意度: 4.8, 是否活跃: '是' },
      { 客户ID: 'C002', 年龄段: '35-44', 性别: '女', 会员等级: '黄金', 消费金额: 8920, 消费频次: 18, 最近消费天数: 12, 满意度: 4.5, 是否活跃: '是' },
      { 客户ID: 'C003', 年龄段: '45-54', 性别: '男', 会员等级: '白银', 消费金额: 4560, 消费频次: 12, 最近消费天数: 28, 满意度: 4.2, 是否活跃: '否' },
      { 客户ID: 'C004', 年龄段: '18-24', 性别: '女', 会员等级: '普通', 消费金额: 1280, 消费频次: 5, 最近消费天数: 45, 满意度: 3.8, 是否活跃: '否' },
      { 客户ID: 'C005', 年龄段: '25-34', 性别: '女', 会员等级: '白金', 消费金额: 22400, 消费频次: 32, 最近消费天数: 3, 满意度: 4.9, 是否活跃: '是' },
      { 客户ID: 'C006', 年龄段: '35-44', 性别: '男', 会员等级: '黄金', 消费金额: 9800, 消费频次: 20, 最近消费天数: 8, 满意度: 4.6, 是否活跃: '是' },
      { 客户ID: 'C007', 年龄段: '55+', 性别: '男', 会员等级: '白银', 消费金额: 3680, 消费频次: 8, 最近消费天数: 35, 满意度: 4.0, 是否活跃: '否' },
      { 客户ID: 'C008', 年龄段: '25-34', 性别: '女', 会员等级: '黄金', 消费金额: 11200, 消费频次: 22, 最近消费天数: 10, 满意度: 4.7, 是否活跃: '是' },
      { 客户ID: 'C009', 年龄段: '18-24', 性别: '男', 会员等级: '普通', 消费金额: 890, 消费频次: 3, 最近消费天数: 60, 满意度: 3.5, 是否活跃: '否' },
      { 客户ID: 'C010', 年龄段: '45-54', 性别: '女', 会员等级: '白金', 消费金额: 18900, 消费频次: 28, 最近消费天数: 6, 满意度: 4.8, 是否活跃: '是' },
    ]
  }
];

export const loadBuiltinDataset = (index: number): DatasetInfo => {
  const dataset = builtinDatasets[index];
  const data = dataset.getData();
  const fields = analyzeFields(data);
  
  return {
    id: uuidv4(),
    name: dataset.name,
    source: 'builtin',
    rowCount: data.length,
    columnCount: fields.length,
    fields,
    data,
    createdAt: Date.now()
  };
};
