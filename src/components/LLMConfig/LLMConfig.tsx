import { useState } from 'react';
import { Drawer, Form, Input, Button, Switch, Divider, Space, Alert, App } from 'antd';
import { SettingOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useAppContext } from '../../context/AppContext';
import { validateLLMConfig } from '../../utils/llmUtils';

interface LLMConfigProps {
  visible: boolean;
  onClose: () => void;
}

const LLMConfig: React.FC<LLMConfigProps> = ({ visible, onClose }) => {
  const { message } = App.useApp();
  const { llmConfig, updateLLMConfig } = useAppContext();
  const [form] = Form.useForm();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSave = () => {
    form.validateFields()
      .then((values) => {
        updateLLMConfig(values);
        
        if (validateLLMConfig(values)) {
          message.success('配置已保存');
          onClose();
        } else {
          message.warning('请填写完整的配置信息');
        }
      })
      .catch(() => {
        message.error('请检查表单填写');
      });
  };

  const handleTestConnection = async () => {
    const values = form.getFieldsValue();
    
    if (!validateLLMConfig(values)) {
      message.error('请先填写完整的配置信息');
      return;
    }

    message.loading({ content: '正在测试连接...', key: 'test' });
    
    try {
      const response = await fetch(`${values.baseUrl}/models`, {
        headers: {
          'Authorization': `Bearer ${values.apiKey}`
        }
      });
      
      if (response.ok) {
        message.success({ content: '连接成功！', key: 'test' });
      } else {
        message.error({ content: '连接失败，请检查配置', key: 'test' });
      }
    } catch (error) {
      message.error({ content: '连接失败: ' + (error as Error).message, key: 'test' });
    }
  };

  const presetModels = [
    { name: 'OpenAI GPT-3.5', baseUrl: 'https://api.openai.com/v1', model: 'gpt-3.5-turbo' },
    { name: 'OpenAI GPT-4', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4' },
    { name: '通义千问', baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-max' },
    { name: '文心一言', baseUrl: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop', model: 'ernie-4.0' },
    { name: '智谱AI', baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4' },
  ];

  return (
    <Drawer
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <SettingOutlined />
          <span>AI模型配置</span>
        </div>
      }
      width={480}
      open={visible}
      onClose={onClose}
      footer={
        <div style={{ textAlign: 'right' }}>
          <Space>
            <Button onClick={onClose}>取消</Button>
            <Button type="primary" onClick={handleSave}>保存配置</Button>
          </Space>
        </div>
      }
    >
      <Alert
        message="配置说明"
        description="请填写您的大模型API配置信息。支持所有兼容OpenAI API格式的模型服务。"
        type="info"
        showIcon
        style={{ marginBottom: 24 }}
      />

      <Form
        form={form}
        layout="vertical"
        initialValues={llmConfig}
      >
        <Divider>快速预设</Divider>
        
        <Space wrap style={{ marginBottom: 24 }}>
          {presetModels.map((preset) => (
            <Button
              key={preset.name}
              size="small"
              onClick={() => {
                form.setFieldsValue({
                  baseUrl: preset.baseUrl,
                  modelName: preset.model
                });
                message.info(`已选择 ${preset.name}`);
              }}
            >
              {preset.name}
            </Button>
          ))}
        </Space>

        <Divider>核心配置</Divider>

        <Form.Item
          name="apiKey"
          label="API Key"
          rules={[{ required: true, message: '请输入API Key' }]}
          tooltip="您的API密钥，将用于调用大模型服务"
        >
          <Input.Password
            placeholder="请输入您的API Key"
            size="large"
          />
        </Form.Item>

        <Form.Item
          name="baseUrl"
          label="Base URL"
          rules={[{ required: true, message: '请输入Base URL' }]}
          tooltip="API基础地址，例如 https://api.openai.com/v1"
        >
          <Input
            placeholder="请输入API Base URL"
            size="large"
          />
        </Form.Item>

        <Form.Item
          name="modelName"
          label="模型名称"
          rules={[{ required: true, message: '请输入模型名称' }]}
          tooltip="要使用的模型名称，例如 gpt-3.5-turbo, qwen-max 等"
        >
          <Input
            placeholder="请输入模型名称"
            size="large"
          />
        </Form.Item>

        <Form.Item>
          <Button 
            type="primary" 
            ghost 
            block 
            icon={<CheckCircleOutlined />}
            onClick={handleTestConnection}
          >
            测试连接
          </Button>
        </Form.Item>

        <Divider>
          <Space>
            <span>高级选项</span>
            <Switch checked={showAdvanced} onChange={setShowAdvanced} size="small" />
          </Space>
        </Divider>

        {showAdvanced && (
          <Alert
            message="高级配置说明"
            description={
              <div>
                <p><strong>支持的模型服务：</strong></p>
                <ul>
                  <li>OpenAI 官方 API</li>
                  <li>阿里云 通义千问 (兼容模式)</li>
                  <li>百度 文心一言</li>
                  <li>智谱 AI</li>
                  <li>Anthropic Claude (需要兼容层)</li>
                  <li>本地部署的模型 (如 Ollama, vLLM)</li>
                </ul>
                <p style={{ marginTop: 12 }}>
                  <strong>注意：</strong>请确保您的API服务支持 chat/completions 接口，并且返回格式兼容OpenAI API。
                </p>
              </div>
            }
            type="info"
          />
        )}
      </Form>
    </Drawer>
  );
};

export default LLMConfig;
