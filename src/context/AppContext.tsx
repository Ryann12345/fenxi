import React, { createContext, useContext, useReducer, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { DatasetInfo, LLMConfig, ChatMessage, ChatHistory } from '../types';

const LLM_CONFIG_STORAGE_KEY = 'ai_analytics_llm_config';

interface AppState {
  currentDataset: DatasetInfo | null;
  datasets: DatasetInfo[];
  llmConfig: LLMConfig;
  currentChat: ChatMessage[];
  chatHistory: ChatHistory[];
  isLoading: boolean;
  error: string | null;
}

type AppAction =
  | { type: 'SET_DATASET'; payload: DatasetInfo | null }
  | { type: 'ADD_DATASET'; payload: DatasetInfo }
  | { type: 'REMOVE_DATASET'; payload: string }
  | { type: 'UPDATE_LLM_CONFIG'; payload: Partial<LLMConfig> }
  | { type: 'ADD_MESSAGE'; payload: ChatMessage }
  | { type: 'CLEAR_CHAT' }
  | { type: 'SAVE_CHAT_HISTORY' }
  | { type: 'LOAD_CHAT_HISTORY'; payload: string }
  | { type: 'DELETE_CHAT_HISTORY'; payload: string }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null };

const loadLLMConfigFromStorage = (): LLMConfig => {
  try {
    const stored = localStorage.getItem(LLM_CONFIG_STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load LLM config from localStorage:', e);
  }
  return {
    apiKey: '',
    baseUrl: 'https://api.openai.com/v1',
    modelName: 'gpt-3.5-turbo'
  };
};

const initialState: AppState = {
  currentDataset: null,
  datasets: [],
  llmConfig: loadLLMConfigFromStorage(),
  currentChat: [],
  chatHistory: [],
  isLoading: false,
  error: null
};

const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_DATASET':
      return {
        ...state,
        currentDataset: action.payload,
        currentChat: []
      };

    case 'ADD_DATASET':
      return {
        ...state,
        datasets: [...state.datasets, action.payload],
        currentDataset: action.payload,
        currentChat: []
      };

    case 'REMOVE_DATASET':
      return {
        ...state,
        datasets: state.datasets.filter(d => d.id !== action.payload),
        currentDataset: state.currentDataset?.id === action.payload ? null : state.currentDataset
      };

    case 'UPDATE_LLM_CONFIG': {
      const newConfig = { ...state.llmConfig, ...action.payload };
      try {
        localStorage.setItem(LLM_CONFIG_STORAGE_KEY, JSON.stringify(newConfig));
      } catch (e) {
        console.error('Failed to save LLM config to localStorage:', e);
      }
      return {
        ...state,
        llmConfig: newConfig
      };
    }

    case 'ADD_MESSAGE':
      return {
        ...state,
        currentChat: [...state.currentChat, action.payload]
      };

    case 'CLEAR_CHAT':
      return {
        ...state,
        currentChat: []
      };

    case 'SAVE_CHAT_HISTORY': {
      if (!state.currentDataset || state.currentChat.length === 0) return state;
      
      const existingHistory = state.chatHistory.find(
        h => h.datasetId === state.currentDataset!.id
      );
      
      if (existingHistory) {
        return {
          ...state,
          chatHistory: state.chatHistory.map(h =>
            h.id === existingHistory.id
              ? { ...h, messages: state.currentChat, updatedAt: Date.now() }
              : h
          )
        };
      }
      
      const newHistory: ChatHistory = {
        id: uuidv4(),
        datasetId: state.currentDataset.id,
        datasetName: state.currentDataset.name,
        messages: state.currentChat,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      
      return {
        ...state,
        chatHistory: [...state.chatHistory, newHistory]
      };
    }

    case 'LOAD_CHAT_HISTORY': {
      const history = state.chatHistory.find(h => h.id === action.payload);
      if (!history) return state;
      
      const dataset = state.datasets.find(d => d.id === history.datasetId);
      
      return {
        ...state,
        currentDataset: dataset || null,
        currentChat: history.messages
      };
    }

    case 'DELETE_CHAT_HISTORY':
      return {
        ...state,
        chatHistory: state.chatHistory.filter(h => h.id !== action.payload)
      };

    case 'SET_LOADING':
      return {
        ...state,
        isLoading: action.payload
      };

    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload
      };

    default:
      return state;
  }
};

interface AppContextType extends AppState {
  setDataset: (dataset: DatasetInfo | null) => void;
  addDataset: (dataset: DatasetInfo) => void;
  removeDataset: (id: string) => void;
  updateLLMConfig: (config: Partial<LLMConfig>) => void;
  addMessage: (message: ChatMessage) => void;
  clearChat: () => void;
  saveChatHistory: () => void;
  loadChatHistory: (id: string) => void;
  deleteChatHistory: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  const setDataset = useCallback((dataset: DatasetInfo | null) => {
    dispatch({ type: 'SET_DATASET', payload: dataset });
  }, []);

  const addDataset = useCallback((dataset: DatasetInfo) => {
    dispatch({ type: 'ADD_DATASET', payload: dataset });
  }, []);

  const removeDataset = useCallback((id: string) => {
    dispatch({ type: 'REMOVE_DATASET', payload: id });
  }, []);

  const updateLLMConfig = useCallback((config: Partial<LLMConfig>) => {
    dispatch({ type: 'UPDATE_LLM_CONFIG', payload: config });
  }, []);

  const addMessage = useCallback((message: ChatMessage) => {
    dispatch({ type: 'ADD_MESSAGE', payload: message });
  }, []);

  const clearChat = useCallback(() => {
    dispatch({ type: 'CLEAR_CHAT' });
  }, []);

  const saveChatHistory = useCallback(() => {
    dispatch({ type: 'SAVE_CHAT_HISTORY' });
  }, []);

  const loadChatHistory = useCallback((id: string) => {
    dispatch({ type: 'LOAD_CHAT_HISTORY', payload: id });
  }, []);

  const deleteChatHistory = useCallback((id: string) => {
    dispatch({ type: 'DELETE_CHAT_HISTORY', payload: id });
  }, []);

  const setLoading = useCallback((loading: boolean) => {
    dispatch({ type: 'SET_LOADING', payload: loading });
  }, []);

  const setError = useCallback((error: string | null) => {
    dispatch({ type: 'SET_ERROR', payload: error });
  }, []);

  const value: AppContextType = {
    ...state,
    setDataset,
    addDataset,
    removeDataset,
    updateLLMConfig,
    addMessage,
    clearChat,
    saveChatHistory,
    loadChatHistory,
    deleteChatHistory,
    setLoading,
    setError
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = (): AppContextType => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
