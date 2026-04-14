import React, { useState, useEffect } from 'react';
import { Card, Table, Typography, Space, Tag, Button, Statistic, Row, Col, DatePicker, Select } from 'antd';
import { motion } from 'framer-motion';
import { ClockCircleOutlined, DatabaseOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import moment from 'moment';

const { Title, Text } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

const LogViewer = () => {
  const [logStats, setLogStats] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [feedbackStats, setFeedbackStats] = useState(null);
  const [recentFeedbacks, setRecentFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState([moment().subtract(7, 'days'), moment()]);
  const [logType, setLogType] = useState('all');

  useEffect(() => {
    fetchLogData();
    fetchFeedbackData();
  }, []);

  const fetchLogData = async () => {
    try {
      setLoading(true);
      
      // 获取日志统计
      const statsResponse = await fetch('http://localhost:8000/api/logs/stats?days=30');
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setLogStats(statsData);
      }
      
      // 获取最近日志
      const logsResponse = await fetch('http://localhost:8000/api/logs/recent?limit=20');
      if (logsResponse.ok) {
        const logsData = await logsResponse.json();
        setRecentLogs(logsData.data || []);
      }
    } catch (error) {
      console.error('获取日志数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFeedbackData = async () => {
    try {
      // 获取反馈统计
      const statsResponse = await fetch('http://localhost:8000/api/feedback/stats');
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setFeedbackStats(statsData);
      }
      
      // 获取最近反馈
      const feedbacksResponse = await fetch('http://localhost:8000/api/feedback/recent?limit=20');
      if (feedbacksResponse.ok) {
        const feedbacksData = await feedbacksResponse.json();
        setRecentFeedbacks(feedbacksData.data || []);
      }
    } catch (error) {
      console.error('获取反馈数据失败:', error);
    }
  };

  const logColumns = [
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text) => (
        <Text style={{ fontSize: 12, color: '#666' }}>
          {moment(text).format('MM-DD HH:mm:ss')}
        </Text>
      ),
      width: 120,
    },
    {
      title: '查询内容',
      dataIndex: 'query',
      key: 'query',
      render: (text) => (
        <Text style={{ fontSize: 13 }} ellipsis={{ tooltip: text }}>
          {text}
        </Text>
      ),
    },
    {
      title: '响应时间',
      dataIndex: 'response_time',
      key: 'response_time',
      render: (text) => (
        <Tag color={text < 1000 ? 'green' : text < 3000 ? 'orange' : 'red'}>
          {Math.round(text)}ms
        </Tag>
      ),
      width: 100,
    },
    {
      title: '结果数量',
      dataIndex: 'result_count',
      key: 'result_count',
      render: (text) => (
        <Text style={{ fontSize: 12 }}>
          {text?.toLocaleString()}
        </Text>
      ),
      width: 90,
    },
    {
      title: '状态',
      dataIndex: 'success',
      key: 'success',
      render: (success) => (
        <Tag icon={success ? <CheckCircleOutlined /> : <CloseCircleOutlined />} 
             color={success ? 'success' : 'error'}>
          {success ? '成功' : '失败'}
        </Tag>
      ),
      width: 80,
    },
  ];

  const feedbackColumns = [
    {
      title: '时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text) => (
        <Text style={{ fontSize: 12, color: '#666' }}>
          {moment(text).format('MM-DD HH:mm:ss')}
        </Text>
      ),
      width: 120,
    },
    {
      title: '查询内容',
      dataIndex: 'query',
      key: 'query',
      render: (text) => (
        <Text style={{ fontSize: 13 }} ellipsis={{ tooltip: text }}>
          {text}
        </Text>
      ),
    },
    {
      title: '反馈类型',
      dataIndex: 'feedback_type',
      key: 'feedback_type',
      render: (type) => (
        <Tag color={type === 'like' ? 'green' : 'red'}>
          {type === 'like' ? '👍 有用' : '👎 没用'}
        </Tag>
      ),
      width: 90,
    },
    {
      title: '响应时间',
      dataIndex: 'response_time',
      key: 'response_time',
      render: (text) => (
        <Text style={{ fontSize: 12 }}>
          {Math.round(text)}ms
        </Text>
      ),
      width: 90,
    },
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="card-elevated" style={{ padding: '24px' }}>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div>
            <Title level={3} style={{ 
              fontFamily: "'Playfair Display', Georgia, serif",
              color: '#333333',
              margin: 0,
              marginBottom: 8,
            }}>
              系统日志与统计
            </Title>
            <Text style={{ color: '#666666', fontSize: 14 }}>
              查看系统使用情况和用户反馈统计
            </Text>
          </div>

          {/* 统计概览 */}
          {logStats && (
            <Row gutter={16}>
              <Col span={6}>
                <Card style={{ background: '#f5f5f5', border: '1px solid #e8e8e8' }}>
                  <Statistic
                    title="总查询数"
                    value={logStats.total_queries}
                    prefix={<DatabaseOutlined />}
                    valueStyle={{ color: '#1890ff' }}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card style={{ background: '#f5f5f5', border: '1px solid #e8e8e8' }}>
                  <Statistic
                    title="平均响应时间"
                    value={logStats.avg_response_time}
                    suffix="ms"
                    prefix={<ClockCircleOutlined />}
                    valueStyle={{ color: '#52c41a' }}
                    precision={0}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card style={{ background: '#f5f5f5', border: '1px solid #e8e8e8' }}>
                  <Statistic
                    title="成功率"
                    value={logStats.success_rate}
                    suffix="%"
                    prefix={<CheckCircleOutlined />}
                    valueStyle={{ color: logStats.success_rate >= 90 ? '#52c41a' : '#faad14' }}
                    precision={1}
                  />
                </Card>
              </Col>
              <Col span={6}>
                <Card style={{ background: '#f5f5f5', border: '1px solid #e8e8e8' }}>
                  <Statistic
                    title="总Token消耗"
                    value={logStats.total_tokens}
                    prefix={<DatabaseOutlined />}
                    valueStyle={{ color: '#722ed1' }}
                    formatter={(value) => value?.toLocaleString()}
                  />
                </Card>
              </Col>
            </Row>
          )}

          {/* 用户反馈统计 */}
          {feedbackStats && (
            <Row gutter={16}>
              <Col span={8}>
                <Card style={{ background: '#f5f5f5', border: '1px solid #e8e8e8' }}>
                  <Statistic
                    title="点赞数"
                    value={feedbackStats.total_likes}
                    prefix="👍"
                    valueStyle={{ color: '#52c41a' }}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card style={{ background: '#f5f5f5', border: '1px solid #e8e8e8' }}>
                  <Statistic
                    title="点踩数"
                    value={feedbackStats.total_dislikes}
                    prefix="👎"
                    valueStyle={{ color: '#f5222d' }}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card style={{ background: '#f5f5f5', border: '1px solid #e8e8e8' }}>
                  <Statistic
                    title="点赞率"
                    value={feedbackStats.like_rate}
                    suffix="%"
                    valueStyle={{ color: feedbackStats.like_rate >= 80 ? '#52c41a' : '#faad14' }}
                    precision={1}
                  />
                </Card>
              </Col>
            </Row>
          )}

          {/* 最近查询日志 */}
          <Card 
            title="最近查询日志" 
            style={{ background: '#fafafa', border: '1px solid #f0f0f0' }}
            headStyle={{ background: '#f5f5f5', borderBottom: '1px solid #e8e8e8' }}
          >
            <Table
              dataSource={recentLogs}
              columns={logColumns}
              pagination={false}
              size="small"
              loading={loading}
              scroll={{ x: true }}
            />
          </Card>

          {/* 最近用户反馈 */}
          <Card 
            title="最近用户反馈" 
            style={{ background: '#fafafa', border: '1px solid #f0f0f0' }}
            headStyle={{ background: '#f5f5f5', borderBottom: '1px solid #e8e8e8' }}
          >
            <Table
              dataSource={recentFeedbacks}
              columns={feedbackColumns}
              pagination={false}
              size="small"
              loading={loading}
              scroll={{ x: true }}
            />
          </Card>

          {/* 操作按钮 */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 16 }}>
            <Button onClick={fetchLogData} loading={loading}>
              刷新数据
            </Button>
            <Button type="primary" onClick={() => {
              // 可以添加导出功能
              const data = {
                logStats,
                feedbackStats,
                recentLogs,
                recentFeedbacks,
                exportTime: new Date().toISOString()
              };
              const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `analytics_log_${Date.now()}.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}>
              导出数据
            </Button>
          </div>
        </Space>
      </div>
    </motion.div>
  );
};

export default LogViewer;