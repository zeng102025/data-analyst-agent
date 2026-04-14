import React, { useState } from 'react';
import { Card, Tabs, Typography, Space, Button } from 'antd';
import { motion } from 'framer-motion';
import { DatabaseOutlined, BarChartOutlined, UserOutlined } from '@ant-design/icons';
import LogViewer from './LogViewer';

const { Title, Text } = Typography;
const { TabPane } = Tabs;

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState('logs');

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="card-elevated" style={{ padding: '24px' }}>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <Title level={3} style={{ 
                fontFamily: "'Playfair Display', Georgia, serif",
                color: '#333333',
                margin: 0,
                marginBottom: 8,
              }}>
                管理面板
              </Title>
              <Text style={{ color: '#666666', fontSize: 14 }}>
                查看系统运行状态和用户反馈数据
              </Text>
            </div>
            <Button type="primary" icon={<BarChartOutlined />}>
              导出报告
            </Button>
          </div>

          <Tabs 
            activeKey={activeTab}
            onChange={setActiveTab}
            size="large"
            tabBarStyle={{ 
              borderBottom: '1px solid #f0f0f0',
              marginBottom: 24,
            }}
          >
            <TabPane 
              tab={
                <span>
                  <DatabaseOutlined />
                  系统日志
                </span>
              } 
              key="logs"
            >
              <LogViewer />
            </TabPane>
            
            <TabPane 
              tab={
                <span>
                  <UserOutlined />
                  用户管理
                </span>
              } 
              key="users"
            >
              <Card style={{ background: '#fafafa', border: '1px solid #f0f0f0' }}>
                <div style={{ textAlign: 'center', padding: '60px 0' }}>
                  <Text style={{ color: '#999999', fontSize: 16 }}>
                    用户管理功能开发中...
                  </Text>
                </div>
              </Card>
            </TabPane>
            
            <TabPane 
              tab={
                <span>
                  <BarChartOutlined />
                  统计分析
                </span>
              } 
              key="analytics"
            >
              <Card style={{ background: '#fafafa', border: '1px solid #f0f0f0' }}>
                <div style={{ textAlign: 'center', padding: '60px 0' }}>
                  <Text style={{ color: '#999999', fontSize: 16 }}>
                    高级统计分析功能开发中...
                  </Text>
                </div>
              </Card>
            </TabPane>
          </Tabs>
        </Space>
      </div>
    </motion.div>
  );
};

export default AdminPanel;