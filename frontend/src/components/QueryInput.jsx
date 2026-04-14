import React, { useState } from 'react';
import { Input, Typography, Space } from 'antd';
import { motion } from 'framer-motion';

const { TextArea } = Input;
const { Text } = Typography;

const QueryInput = ({ onQuery, disabled }) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);

  const handleQuery = async () => {
    if (!query.trim()) {
      return;
    }

    setLoading(true);
    try {
      await onQuery(query, 'python');
    } finally {
      setLoading(false);
    }
  };

  const exampleQueries = [
    '计算每个城市的销售额',
    '计算每个城市的平均销售额',
    '统计各城市最高销售额',
    '展示所有数据',
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div 
        className="card-elevated"
        style={{ 
          padding: '24px',
          transition: 'all 0.3s ease',
          ...(focused && {
            borderColor: '#1890ff',
            boxShadow: '0 0 20px rgba(24, 144, 255, 0.15)',
          })
        }}
      >
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <Text style={{ 
                fontFamily: "'Playfair Display', Georgia, serif",
                color: '#333333',
                fontSize: 18,
                fontWeight: 600,
              }}>
                智能查询
              </Text>
              <Text style={{ 
                color: '#666666', 
                fontSize: 12, 
                marginLeft: 12,
                letterSpacing: '0.5px',
              }}>
                用自然语言描述您的分析需求
              </Text>
            </div>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                          style={{
                            width: 32,
                            height: 32,
                            background: 'rgba(24, 144, 255, 0.1)',
                            borderRadius: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1890ff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </motion.div>
          </div>

          <TextArea
            placeholder="例如：计算每个城市的销售额占比..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            rows={2}
            disabled={disabled}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onPressEnter={(e) => {
              if (e.shiftKey) return;
              e.preventDefault();
              handleQuery();
            }}
            style={{
              background: '#ffffff',
              border: '1px solid #d9d9d9',
              borderRadius: '12px',
              color: '#333333',
              fontSize: 14,
              fontFamily: "'Source Sans Pro', 'Segoe UI', system-ui, sans-serif",
              resize: 'none',
              transition: 'all 0.3s ease',
            }}
            className="input-elegant"
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <Space wrap style={{ flex: 1 }}>
              {exampleQueries.map((example, index) => (
                <motion.button
                  key={index}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setQuery(example)}
                  disabled={disabled}
                  style={{
                    background: 'rgba(24, 144, 255, 0.05)',
                    border: '1px solid rgba(24, 144, 255, 0.2)',
                    borderRadius: '20px',
                    padding: '6px 14px',
                    color: '#1890ff',
                    fontSize: 11,
                    fontWeight: 500,
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s ease',
                    fontFamily: "'Source Sans Pro', 'Segoe UI', system-ui, sans-serif",
                  }}
                >
                  {example}
                </motion.button>
              ))}
            </Space>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleQuery}
              disabled={disabled || !query.trim() || loading}
              style={{
                background: disabled || !query.trim() || loading
                  ? '#f5f5f5'
                  : 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
                border: 'none',
                borderRadius: '10px',
                padding: '10px 24px',
                color: disabled || !query.trim() || loading ? '#999999' : '#ffffff',
                fontSize: 13,
                fontWeight: 600,
                cursor: disabled || !query.trim() || loading ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s ease',
                fontFamily: "'Source Sans Pro', 'Segoe UI', system-ui, sans-serif",
                letterSpacing: '0.5px',
                boxShadow: disabled || !query.trim() || loading
                  ? 'none'
                  : '0 4px 15px rgba(24, 144, 255, 0.3)',
                minWidth: 120,
              }}
            >
              {loading ? '分析中...' : '执行查询'}
            </motion.button>
          </div>
        </Space>
      </div>
    </motion.div>
  );
};

export default QueryInput;