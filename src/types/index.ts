export interface DataField {
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean';
  sampleValues: string[];
  missingCount: number;
  missingPercentage: number;
  uniqueCount: number;
  uniquePercentage: number;
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  outliers?: number[];
  outlierIndices?: number[];
}

export interface DatasetInfo {
  id: string;
  name: string;
  source: 'upload' | 'builtin';
  rowCount: number;
  columnCount: number;
  fields: DataField[];
  data: Record<string, unknown>[];
  createdAt: number;
}

export interface LLMConfig {
  apiKey: string;
  baseUrl: string;
  modelName: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  charts?: ChartData[];
  insights?: Insight[];
}

export interface ChartData {
  id: string;
  type: 'bar' | 'line' | 'pie' | 'scatter' | 'area' | 'table';
  title: string;
  description: string;
  config: Record<string, unknown>;
}

export interface Insight {
  id: string;
  type: 'trend' | 'anomaly' | 'correlation' | 'summary' | 'outlier';
  title: string;
  description: string;
  severity?: 'low' | 'medium' | 'high';
  affectedFields?: string[];
}

export interface ChatHistory {
  id: string;
  datasetId: string;
  datasetName: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}
