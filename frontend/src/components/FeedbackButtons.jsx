import React, { useState, useEffect } from 'react';
import { Button, Space, message, Tooltip, Typography } from 'antd';
import { LikeOutlined, DislikeOutlined, LikeFilled, DislikeFilled } from '@ant-design/icons';
import { motion } from 'framer-motion';
import localLogger from '../utils/localLogger';

const { Text } = Typography;

const FeedbackButtons = ({ query, result, responseTime, tokenUsage, onFeedbackSubmit }) => {
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  // 简化的反馈检查 - 基于本地sessionStorage
  useEffect(() => {
    const checkExistingFeedback = () => {
      if (!query) return;
      
      try {
        // 使用sessionStorage来避免同一查询的重复反馈
        const feedbackKey = `feedback_${query}`;
        const existingFeedback = sessionStorage.getItem(feedbackKey);
        
        if (existingFeedback) {
          setFeedback(existingFeedback);
          setHasSubmitted(true);
        }
      } catch (error) {
        console.error('检查反馈状态失败:', error);
      }
    };

    checkExistingFeedback();
  }, [query]);

  const handleFeedback = async (type) => {
          if (hasSubmitted) {
            message.info('您已经提交过反馈了');
            return;
          }
    
                  // 使用sessionStorage记录反馈状态
                  try {
                    const feedbackKey = `feedback_${query}`;
                    sessionStorage.setItem(feedbackKey, type);
                  } catch (error) {
                    console.error('保存反馈状态失败:', error);
                  }
                  
                  // 记录到本地日志
                  localLogger.logFeedback(query, type, responseTime || 0);    setLoading(true);
    try {
      const feedbackData = {
        query: query,
        result: result,
        feedback_type: type, // 'like' 或 'dislike'
        response_time: responseTime,
        token_usage: tokenUsage,
        timestamp: new Date().toISOString(),
        user_agent: navigator.userAgent,
        ip_address: await getClientIP(),
      };

      const response = await fetch('http://localhost:8000/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(feedbackData),
      });

      if (response.ok) {
        const result = await response.json();
        setFeedback(type);
        setHasSubmitted(true);
        message.success(type === 'like' ? '感谢您的点赞！' : '感谢您的反馈！');
        
        // 调用父组件回调
        if (onFeedbackSubmit) {
          onFeedbackSubmit(type, result);
        }
      } else {
        // API失败时仍然记录到本地日志
        console.log(`本地反馈记录: ${type} - ${query}`);
        setFeedback(type);
        setHasSubmitted(true);
        message.success(type === 'like' ? '感谢您的点赞！' : '感谢您的反馈！');
      }
    } catch (error) {
      console.error('提交反馈失败:', error);
      // 网络错误时仍然记录到本地日志
      console.log(`本地反馈记录: ${type} - ${query}`);
      localLogger.logFeedback(query, type, responseTime || 0);
      setFeedback(type);
      setHasSubmitted(true);
      message.success(type === 'like' ? '感谢您的点赞！' : '感谢您的反馈！');
    } finally {
      setLoading(false);
    }
  };

  const getClientIP = async () => {
    try {
      const response = await fetch('https://api.ipify.org?format=json');
      const data = await response.json();
      return data.ip;
    } catch (error) {
      console.error('获取IP地址失败:', error);
      return 'unknown';
    }
  };

  const getLikeCount = async () => {
    // 这里可以添加获取点赞数量的逻辑
    try {
      const response = await fetch('http://localhost:8000/api/feedback/stats');
      if (response.ok) {
        const data = await response.json();
        return data.likes || 0;
      }
    } catch (error) {
      console.error('获取点赞统计失败:', error);
    }
    return 0;
  };

  return (
    <div style={{ 
      display: 'flex', 
      alignItems: 'center', 
      gap: 16,
      padding: '16px 0',
      borderTop: '1px solid #f0f0f0',
      marginTop: 16,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Text style={{ color: '#666666', fontSize: 14 }}>
          这个分析结果对您有帮助吗？
        </Text>
      </div>
      
      <Space size="small">
        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Tooltip title={hasSubmitted ? '已提交反馈' : '点赞'}>
            <Button
              type={feedback === 'like' ? 'primary' : 'default'}
              icon={feedback === 'like' ? <LikeFilled /> : <LikeOutlined />}
              onClick={() => handleFeedback('like')}
              loading={loading}
              disabled={hasSubmitted}
              style={{
                background: feedback === 'like' ? '#1890ff' : '#ffffff',
                borderColor: feedback === 'like' ? '#1890ff' : '#d9d9d9',
                color: feedback === 'like' ? '#ffffff' : '#666666',
              }}
              size="small"
            >
              有用
            </Button>
          </Tooltip>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <Tooltip title={hasSubmitted ? '已提交反馈' : '点踩'}>
            <Button
              type={feedback === 'dislike' ? 'primary' : 'default'}
              icon={feedback === 'dislike' ? <DislikeFilled /> : <DislikeOutlined />}
              onClick={() => handleFeedback('dislike')}
              loading={loading}
              disabled={hasSubmitted}
              style={{
                background: feedback === 'dislike' ? '#ff4d4f' : '#ffffff',
                borderColor: feedback === 'dislike' ? '#ff4d4f' : '#d9d9d9',
                color: feedback === 'dislike' ? '#ffffff' : '#666666',
              }}
              size="small"
            >
              没用
            </Button>
          </Tooltip>
        </motion.div>
      </Space>

      {hasSubmitted && (
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Text style={{ color: '#52c41a', fontSize: 12 }}>
            ✓ 反馈已提交，感谢您的参与！
          </Text>
        </motion.div>
      )}

      {/* 响应时间和Token消耗显示 */}
      {(responseTime || tokenUsage) && (
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 16 }}>
          {responseTime && (
            <Text style={{ color: '#999999', fontSize: 12 }}>
              响应时间: {responseTime}ms
            </Text>
          )}
          {tokenUsage && (
            <Text style={{ color: '#999999', fontSize: 12 }}>
              Token消耗: {tokenUsage}
            </Text>
          )}
        </div>
      )}
    </div>
  );
};

export default FeedbackButtons;