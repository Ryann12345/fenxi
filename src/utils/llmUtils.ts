import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { LLMConfig, ChatMessage, ChartData, Insight, DatasetInfo, DataField } from '../types';

export interface AIResponse {
  text: string;
  charts: ChartData[];
  insights: Insight[];
}

const generateSystemPrompt = (dataset: DatasetInfo): string => {
  const fieldsInfo = dataset.fields.map(f => {
    const typeDesc = f.type === 'number' ? '数值型' : f.type === 'date' ? '日期型' : f.type === 'boolean' ? '布尔型' : '字符串型';
    const stats = f.type === 'number' ? `, 范围: ${f.min}~${f.max}, 均值: ${f.mean?.toFixed(2)}, 中位数: ${f.median?.toFixed(2)}` : '';
    const missing = f.missingCount > 0 ? `, 缺失值: ${f.missingCount}个(${f.missingPercentage.toFixed(1)}%)` : '';
    return `- ${f.name}: ${typeDesc}${stats}${missing}`;
  }).join('\n');

  const sampleData = dataset.data.slice(0, 5).map(row => {
    return Object.entries(row).map(([k, v]) => `${k}: ${v}`).join(', ');
  }).join('\n');

  return `你是一位专业的数据分析师。请基于用户提供的数据进行分析。

数据集信息：
- 数据集名称：${dataset.name}
- 数据行数：${dataset.rowCount}
- 数据列数：${dataset.columnCount}

字段信息：
${fieldsInfo}

数据示例（前5行）：
${sampleData}

请根据用户的问题进行数据分析，并按以下JSON格式返回结果：
{
  "text": "用中文详细回答用户的问题，提供数据洞察和业务建议",
  "charts": [
    {
      "type": "bar|line|pie|scatter|area|table",
      "title": "图表标题",
      "description": "图表说明",
      "config": {
        "xAxis": "X轴字段名",
        "yAxis": "Y轴字段名",
        "series": ["数据系列字段名"],
        "aggregation": "sum|count|avg|min|max"
      }
    }
  ],
  "insights": [
    {
      "type": "trend|anomaly|correlation|summary|outlier",
      "title": "洞察标题",
      "description": "详细描述",
      "severity": "low|medium|high",
      "affectedFields": ["相关字段名"]
    }
  ]
}

注意：
1. text部分要用简洁清晰的中文解释分析结果
2. charts部分要根据问题推荐最合适的可视化图表
3. insights部分要识别数据中的趋势、异常、相关性等关键信息
4. 如果发现异常值或缺失值，请在insights中特别指出
5. 所有字段名必须严格匹配数据中的实际字段名`;
};

export const callLLM = async (
  config: LLMConfig,
  messages: ChatMessage[],
  dataset: DatasetInfo
): Promise<AIResponse> => {
  const systemPrompt = generateSystemPrompt(dataset);
  
  const formattedMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.slice(-10).map(m => ({
      role: m.role,
      content: m.content
    }))
  ];

  try {
    const response = await axios.post(
      `${config.baseUrl}/chat/completions`,
      {
        model: config.modelName,
        messages: formattedMessages,
        temperature: 0.7,
        max_tokens: 4096,
        response_format: { type: 'json_object' }
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey}`
        },
        timeout: 120000
      }
    );

    const content = response.data.choices[0].message.content;
    const parsed = parseAIResponse(content);
    
    return parsed;
  } catch (error) {
    console.error('LLM调用失败:', error);
    throw new Error(`AI分析失败: ${error instanceof Error ? error.message : '未知错误'}`);
  }
};

export const parseAIResponse = (content: string): AIResponse => {
  try {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return {
        text: content,
        charts: [],
        insights: []
      };
    }
    
    const parsed = JSON.parse(jsonMatch[0]);
    
    return {
      text: parsed.text || content,
      charts: (parsed.charts || []).map((c: Record<string, unknown>) => ({
        id: uuidv4(),
        type: c.type as ChartData['type'] || 'bar',
        title: c.title as string || '图表',
        description: c.description as string || '',
        config: (c.config as Record<string, unknown>) || {}
      })),
      insights: (parsed.insights || []).map((i: Record<string, unknown>) => ({
        id: uuidv4(),
        type: i.type as Insight['type'] || 'summary',
        title: i.title as string || '洞察',
        description: i.description as string || '',
        severity: i.severity as Insight['severity'] || 'medium',
        affectedFields: (i.affectedFields as string[]) || []
      }))
    };
  } catch {
    return {
      text: content,
      charts: [],
      insights: []
    };
  }
};

export const generateChartConfig = (
  chart: ChartData,
  data: Record<string, unknown>[],
  fields: DataField[]
): Record<string, unknown> => {
  const config = chart.config;
  const xField = config.xAxis as string;
  const yField = config.yAxis as string;
  const seriesField = (config.series as string[])[0];
  const aggregation = config.aggregation as string || 'sum';

  switch (chart.type) {
    case 'bar':
    case 'line':
    case 'area': {
      const groupedData = aggregateData(data, xField, yField, seriesField, aggregation);
      const categories = Object.keys(groupedData);
      
      if (seriesField) {
        const seriesValues = new Set(data.map(d => String(d[seriesField])));
        return {
          type: chart.type,
          title: { text: chart.title },
          tooltip: { trigger: 'axis' },
          legend: { data: Array.from(seriesValues) },
          xAxis: { type: 'category', data: categories },
          yAxis: { type: 'value' },
          series: Array.from(seriesValues).map(series => ({
            name: series,
            type: chart.type,
            data: categories.map(cat => {
              const key = `${cat}_${series}`;
              return groupedData[key]?.value || 0;
            })
          }))
        };
      }
      
      return {
        type: chart.type,
        title: { text: chart.title },
        tooltip: { trigger: 'axis' },
        xAxis: { type: 'category', data: categories },
        yAxis: { type: 'value' },
        series: [{
          name: yField,
          type: chart.type,
          data: categories.map(cat => groupedData[cat]?.value || 0)
        }]
      };
    }

    case 'pie': {
      const groupedData = aggregateData(data, xField, yField, undefined, aggregation);
      return {
        type: 'pie',
        title: { text: chart.title, left: 'center' },
        tooltip: { trigger: 'item' },
        legend: { orient: 'vertical', left: 'left' },
        series: [{
          type: 'pie',
          radius: '60%',
          data: Object.entries(groupedData).map(([name, info]) => ({
            name,
            value: info.value
          }))
        }]
      };
    }

    case 'scatter': {
      return {
        type: 'scatter',
        title: { text: chart.title },
        tooltip: { trigger: 'item' },
        xAxis: { type: 'value', name: xField },
        yAxis: { type: 'value', name: yField },
        series: [{
          type: 'scatter',
          data: data.map(d => [
            Number(d[xField]),
            Number(d[yField])
          ]).filter(v => !isNaN(v[0]) && !isNaN(v[1]))
        }]
      };
    }

    default:
      return {};
  }
};

const aggregateData = (
  data: Record<string, unknown>[],
  groupField: string,
  valueField: string,
  seriesField?: string,
  aggregation: string = 'sum'
): Record<string, { value: number; count: number }> => {
  const result: Record<string, { value: number; count: number }> = {};

  data.forEach(row => {
    const groupValue = String(row[groupField]);
    const seriesValue = seriesField ? String(row[seriesField]) : '';
    const key = seriesValue ? `${groupValue}_${seriesValue}` : groupValue;
    const numValue = Number(row[valueField]);

    if (!result[key]) {
      result[key] = { value: 0, count: 0 };
    }

    if (!isNaN(numValue)) {
      switch (aggregation) {
        case 'sum':
          result[key].value += numValue;
          break;
        case 'count':
          result[key].value += 1;
          break;
        case 'avg':
          result[key].value += numValue;
          result[key].count += 1;
          break;
        case 'min':
          result[key].value = result[key].count === 0 ? numValue : Math.min(result[key].value, numValue);
          result[key].count += 1;
          break;
        case 'max':
          result[key].value = result[key].count === 0 ? numValue : Math.max(result[key].value, numValue);
          result[key].count += 1;
          break;
      }
    }
  });

  Object.keys(result).forEach(key => {
    if (aggregation === 'avg' && result[key].count > 0) {
      result[key].value = result[key].value / result[key].count;
    }
  });

  return result;
};

export const validateLLMConfig = (config: LLMConfig): boolean => {
  return !!(config.apiKey.trim() && config.baseUrl.trim() && config.modelName.trim());
};
