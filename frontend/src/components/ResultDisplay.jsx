import React, { useState, useEffect, useRef } from 'react';
import { Card, Table, Typography, Space, Tabs, Select, Row, Col, Tag, Button } from 'antd';
import { motion } from 'framer-motion';
import * as echarts from 'echarts';
import { DownloadOutlined } from '@ant-design/icons';
import FeedbackButtons from './FeedbackButtons';

const { Title, Text } = Typography;
const { TabPane } = Tabs;
const { Option } = Select;

const ResultDisplay = ({ result, query, responseTime, tokenUsage }) => {
  const [chartType, setChartType] = useState('column');
  const [stackMode, setStackMode] = useState(false);
  const [activeTab, setActiveTab] = useState('chart');
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  if (!result || !result.result || result.result.length === 0) {
    return null;
  }

  const { result: data, columns, code, code_type } = result;

  useEffect(() => {
    if (query) {
      const queryLower = query.toLowerCase();
      const numericColumns = columns.filter(col => 
        data.some(item => typeof item[col] === 'number')
      );
      
      if (queryLower.includes('占比') || queryLower.includes('比例') || queryLower.includes('percent') || queryLower.includes('分布')) {
        setChartType('pie');
      } else if (queryLower.includes('趋势') || queryLower.includes('变化') || queryLower.includes('trend')) {
        setChartType('line');
      } else if (queryLower.includes('top') || queryLower.includes('前') || queryLower.includes('排行')) {
        setChartType('bar');
      } else {
        if (numericColumns.length >= 2) {
          setChartType('column');
          setStackMode(true);
        } else {
          setChartType('column');
          setStackMode(false);
        }
      }
    }
  }, [query, columns, data]);

  useEffect(() => {
    if (activeTab === 'chart' && chartRef.current) {
      renderChart();
      // 延迟调用 resize 确保 DOM 已完全渲染
      setTimeout(() => {
        if (chartInstance.current) {
          chartInstance.current.resize();
        }
      }, 100);
    }
    return () => {
      if (chartInstance.current) {
        chartInstance.current.dispose();
      }
    };
  }, [chartType, stackMode, data, columns, activeTab]);

  const dataSource = data.map((item, index) => ({ ...item, key: index }));
      const tableColumns = columns.map(col => ({
      title: (
        <Text style={{ 
          color: '#333333', 
          fontWeight: 600,
          fontFamily: "'Playfair Display', Georgia, serif",
        }}>
          {col}
        </Text>
      ),
      dataIndex: col,
      key: col,
      sorter: (a, b) => {
        const valA = a[col];
        const valB = b[col];
        if (typeof valA === 'number' && typeof valB === 'number') {
          return valA - valB;
        }
        return String(valA).localeCompare(String(valB));
      },
      render: (text) => (
        <Text style={{ color: '#333333', fontSize: 13 }}>
          {typeof text === 'number' ? text.toLocaleString() : text}
        </Text>
      ),
    }));
  const downloadCSV = () => {
    const csvContent = [
      columns.join(','),
      ...data.map(row => columns.map(col => {
        const value = row[col];
        if (value === null || value === undefined) return '';
        if (typeof value === 'number') return value.toString();
        return `"${String(value).replace(/"/g, '""')}"`;
      }).join(','))
    ].join('\n');
    
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `data_${Date.now()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const downloadExcel = () => {
    const excelContent = data.map(row => {
      const newRow = {};
      columns.forEach(col => {
        newRow[col] = row[col];
      });
      return newRow;
    });
    
    const worksheet = JSON.stringify(excelContent);
    const blob = new Blob([worksheet], { type: 'application/json' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `data_${Date.now()}.json`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderChart = () => {
    if (!chartRef.current || data.length === 0) return;

    if (chartInstance.current) {
      chartInstance.current.dispose();
    }

    chartInstance.current = echarts.init(chartRef.current);

    const numericColumns = columns.filter(col => 
      data.some(item => typeof item[col] === 'number')
    );
    const categoryColumns = columns.filter(col => 
      !numericColumns.includes(col)
    );

    if (numericColumns.length === 0 || categoryColumns.length === 0) {
      return;
    }

    const categoryCol = categoryColumns[0];
    const categoryData = data.map(item => item[categoryCol]);
    const valueColumns = numericColumns;

    // 根据类别数量自适应计算柱子宽度
    const categoryCount = categoryData.length;
    const calculateBarWidth = () => {
      if (stackMode) {
        return '60%';
      }
      // 类别越多，柱子越细
      if (categoryCount <= 5) return '50%';
      if (categoryCount <= 10) return '40%';
      if (categoryCount <= 20) return '30%';
      if (categoryCount <= 30) return '20%';
      return '15%';
    };
    const barWidth = calculateBarWidth();

    const colors = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1', '#13c2c2', '#fa8c16', '#eb2f96'];

    const commonOption = {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: '#1890ff',
        textStyle: {
          color: '#333333',
          fontSize: 12,
        },
        axisPointer: {
          type: 'shadow',
        },
      },
      legend: {
        data: valueColumns,
        textStyle: {
          color: '#666666',
          fontSize: 12,
        },
        top: 10,
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        top: '15%',
        containLabel: true,
      },
    };

    let option = {};

    switch (chartType) {
      case 'line':
        option = {
          ...commonOption,
          tooltip: {
            trigger: 'axis',
            backgroundColor: 'rgba(22, 22, 42, 0.95)',
            borderColor: 'rgba(135, 206, 235, 0.3)',
            textStyle: { color: '#f8f7f2', fontSize: 12 },
          },
          xAxis: {
            type: 'category',
            data: categoryData,
            axisLine: { lineStyle: { color: '#e8e8e8' } },
            axisLabel: { color: '#666666', fontSize: 11 },
          },
          yAxis: {
            type: 'value',
            splitLine: { lineStyle: { color: '#f0f0f0' } },
            axisLabel: { color: '#666666', fontSize: 11 },
          },
          series: valueColumns.map((col, index) => ({
            name: col,
            type: 'line',
            data: data.map(item => item[col]),
            smooth: true,
            stack: stackMode ? 'total' : null,
            areaStyle: stackMode ? {
              opacity: 0.3,
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: colors[index % colors.length] },
                { offset: 1, color: 'rgba(232, 213, 183, 0.05)' }
              ])
            } : null,
            lineStyle: {
              width: 3,
              color: colors[index % colors.length],
            },
            itemStyle: {
              color: colors[index % colors.length],
            },
            emphasis: {
              focus: 'series',
            },
          })),
        };
        break;

      case 'column':
        option = {
          ...commonOption,
          xAxis: {
            type: 'category',
            data: categoryData,
            axisLine: { lineStyle: { color: '#e8e8e8' } },
            axisLabel: { color: '#666666', fontSize: 11 },
            axisTick: {
              alignWithLabel: true,
            },
          },
          yAxis: {
            type: 'value',
            splitLine: { lineStyle: { color: '#f0f0f0' } },
            axisLabel: { color: '#666666', fontSize: 11 },
          },
          series: valueColumns.map((col, index) => ({
            name: col,
            type: 'bar',
            data: data.map(item => item[col]),
            stack: stackMode ? 'total' : null,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: colors[index % colors.length] },
                { offset: 1, color: `${colors[index % colors.length]}66` }
              ]),
              borderRadius: [4, 4, 0, 0],
            },
            barWidth: stackMode ? '60%' : '25%',
            barGap: '60%',
            emphasis: {
              focus: 'series',
            },
          })),
        };
        break;

      case 'bar':
        option = {
          ...commonOption,
          xAxis: {
            type: 'value',
            splitLine: { lineStyle: { color: '#f0f0f0' } },
            axisLabel: { color: '#666666', fontSize: 11 },
          },
          yAxis: {
            type: 'category',
            data: categoryData,
            axisLine: { lineStyle: { color: '#e8e8e8' } },
            axisLabel: { color: '#666666', fontSize: 11 },
            axisTick: {
              alignWithLabel: true,
            },
          },
          series: valueColumns.map((col, index) => ({
            name: col,
            type: 'bar',
            data: data.map(item => item[col]),
            stack: stackMode ? 'total' : null,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: colors[index % colors.length] },
                { offset: 1, color: `${colors[index % colors.length]}66` }
              ]),
              borderRadius: [0, 4, 4, 0],
            },
            barWidth: stackMode ? '60%' : '25%',
            barGap: '60%',
            emphasis: {
              focus: 'series',
            },
          })),
        };
        break;

      case 'pie':
        // 优先查找占比列
        const percentColumn = valueColumns.find(col => 
          col.toLowerCase().includes('占比') || 
          col.toLowerCase().includes('比例') || 
          col.toLowerCase().includes('percent') ||
          col.includes('%')
        );
        
        // 使用占比列数据，如果没有占比列则使用第一个数值列
        const pieValueColumn = percentColumn || valueColumns[0];
        
        const pieData = data.map(item => ({ 
          name: item[categoryCol], 
          value: item[pieValueColumn] 
        }));
        
        option = {
          backgroundColor: 'transparent',
          tooltip: {
            trigger: 'item',
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            borderColor: '#1890ff',
            textStyle: { color: '#333333', fontSize: 12 },
            formatter: '{b}: {c}',
          },
          legend: {
            orient: 'vertical',
            right: '5%',
            top: 'center',
            textStyle: { color: '#666666', fontSize: 12 },
            data: pieData.map(item => item.name),
          },
          series: [
            {
              type: 'pie',
              radius: ['40%', '70%'],
              center: ['40%', '50%'],
              avoidLabelOverlap: false,
              itemStyle: {
                borderRadius: 8,
                borderColor: '#ffffff',
                borderWidth: 2,
              },
              label: {
                show: true,
                position: 'outside',
                color: '#333333',
                fontSize: 11,
                formatter: '{b}\n{d}%',
              },
              emphasis: {
                label: {
                  show: true,
                  fontSize: 14,
                  fontWeight: 'bold',
                },
                itemStyle: {
                  shadowBlur: 10,
                  shadowOffsetX: 0,
                  shadowColor: 'rgba(24, 144, 255, 0.3)',
                },
              },
              labelLine: {
                show: true,
                lineStyle: { color: '#d9d9d9' },
              },
              data: pieData,
            },
          ],
        };
        break;

      default:
        option = commonOption;
    }

    chartInstance.current.setOption(option, true);

    const handleResize = () => {
      if (chartInstance.current) {
        chartInstance.current.resize();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  };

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
              <Title level={4} style={{ 
                fontFamily: "'Playfair Display', Georgia, serif",
                color: '#333333',
                margin: 0,
                fontSize: 22,
              }}>
                分析结果
              </Title>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 8 }}>
                <div className="decorative-line" style={{ width: 40 }} />
                <Text style={{ color: '#666666', fontSize: 12, letterSpacing: '0.5px' }}>
                  {data.length.toLocaleString()} 条记录 · {columns.length} 个字段
                </Text>
              </div>
            </div>
            <motion.div
              animate={{ 
                boxShadow: ['0 0 0 rgba(135, 206, 235, 0)', '0 0 20px rgba(135, 206, 235, 0.3)', '0 0 0 rgba(135, 206, 235, 0)']
              }}
              transition={{ duration: 2, repeat: Infinity }}
                          style={{
                            width: 12,
                            height: 12,
                            background: '#1890ff',
                            borderRadius: '50%',
                          }}            />
          </div>

          <Tabs 
            activeKey={activeTab}
            onChange={setActiveTab}
            size="large"
          >
            <TabPane tab={
              <span style={{ 
                color: activeTab === 'chart' ? '#1890ff' : '#666666',
                fontWeight: activeTab === 'chart' ? 600 : 400,
                fontSize: 14,
              }}>
                图表可视化
              </span>
            } key="chart">
              <Space direction="vertical" size="large" style={{ width: '100%' }}>
                <Row justify="space-between" align="middle" style={{ flexWrap: 'wrap', gap: 16 }}>
                  <Col>
                    <Space size="middle">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
                        style={{
                          width: 36,
                          height: 36,
                          background: 'rgba(24, 144, 255, 0.1)',
                          borderRadius: '10px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1890ff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 3v18h18" />
                          <path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3" />
                        </svg>
                      </motion.div>
                      <div>
                        <Text style={{ 
                          color: '#333333', 
                          fontWeight: 600,
                          fontSize: 14,
                        }}>
                          图表类型
                        </Text>
                      </div>
                      <Select
                        value={chartType}
                        onChange={setChartType}
                        style={{ width: 140 }}
                        size="large"
                        dropdownStyle={{
                          background: '#ffffff',
                          border: '1px solid #d9d9d9',
                        }}
                      >
                        <Option value="line">折线图</Option>
                        <Option value="column">柱状图</Option>
                        <Option value="bar">条形图</Option>
                        <Option value="pie">饼图</Option>
                      </Select>
                      {chartType !== 'pie' && (
                        <>
                          <div>
                            <Text style={{ 
                              color: '#333333', 
                              fontWeight: 600,
                              fontSize: 14,
                            }}>
                              堆积模式
                            </Text>
                          </div>
                          <Select
                            value={stackMode}
                            onChange={setStackMode}
                            style={{ width: 100 }}
                            size="large"
                            dropdownStyle={{
                              background: '#ffffff',
                              border: '1px solid #d9d9d9',
                            }}
                          >
                            <Option value={false}>基础</Option>
                            <Option value={true}>堆积</Option>
                          </Select>
                        </>
                      )}
                    </Space>
                  </Col>
                  <Col>
                    <Tag color="success" style={{
                      background: 'rgba(82, 196, 26, 0.1)',
                      borderColor: 'rgba(82, 196, 26, 0.3)',
                      color: '#52c41a',
                      fontSize: 12,
                      padding: '4px 12px',
                    }}>
                      {data.length.toLocaleString()} 条数据
                    </Tag>
                  </Col>
                </Row>

                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5 }}
                  style={{
                    background: '#fafafa',
                    border: '1px solid #f0f0f0',
                    borderRadius: '16px',
                    padding: '24px',
                  }}
                >
                  <div ref={chartRef} style={{ width: '100%', height: '550px' }} />
                </motion.div>
              </Space>
            </TabPane>

            <TabPane tab={
              <span style={{ 
                color: activeTab === 'table' ? '#1890ff' : '#666666',
                fontWeight: activeTab === 'table' ? 600 : 400,
                fontSize: 14,
              }}>
                数据表格
              </span>
            } key="table">
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Space>
                    <Button
                      icon={<DownloadOutlined />}
                      onClick={downloadCSV}
                      style={{
                        background: 'rgba(24, 144, 255, 0.1)',
                        borderColor: 'rgba(24, 144, 255, 0.3)',
                        color: '#1890ff',
                      }}
                    >
                      下载 CSV
                    </Button>
                    <Button
                      icon={<DownloadOutlined />}
                      onClick={downloadExcel}
                      style={{
                        background: 'rgba(24, 144, 255, 0.1)',
                        borderColor: 'rgba(24, 144, 255, 0.3)',
                        color: '#1890ff',
                      }}
                    >
                      下载 JSON
                    </Button>
                  </Space>
                </div>
                <Table
                  dataSource={dataSource}
                  columns={tableColumns}
                  pagination={{
                    pageSize: 15,
                    showSizeChanger: true,
                    showTotal: (total) => (
                      <Text style={{ color: '#666666', fontSize: 12 }}>
                        共 {total.toLocaleString()} 条
                      </Text>
                    ),
                    style: {
                      color: '#333333',
                    },
                  }}
                  scroll={{ x: true }}
                  size="middle"
                />
              </Space>
            </TabPane>

            <TabPane tab={
              <span style={{ 
                color: activeTab === 'code' ? '#1890ff' : '#666666',
                fontWeight: activeTab === 'code' ? 600 : 400,
                fontSize: 14,
              }}>
                生成代码
              </span>
            } key="code">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                style={{
                  background: '#f5f5f5',
                  border: '1px solid #e8e8e8',
                  borderRadius: '12px',
                  padding: '20px',
                }}
              >
                <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="decorative-dot" />
                    <Text style={{ color: '#1890ff', fontSize: 12, fontWeight: 600, letterSpacing: '0.5px' }}>
                      {code_type === 'python' ? 'Python (pandas)' : 'SQL'}
                    </Text>
                  </div>
                  <pre style={{
                    background: '#ffffff',
                    padding: 16,
                    borderRadius: 8,
                    overflow: 'auto',
                    maxHeight: 500,
                    margin: 0,
                    fontSize: 12,
                    lineHeight: 1.6,
                    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                    border: '1px solid #e8e8e8',
                  }}>
                    <code style={{ color: '#333333' }}>{code}</code>
                  </pre>
                </Space>
              </motion.div>
            </TabPane>
          </Tabs>
        </Space>
        
        {/* 用户反馈区域 */}
        <FeedbackButtons 
          query={query}
          result={result}
          responseTime={responseTime}
          tokenUsage={tokenUsage}
          onFeedbackSubmit={(type, result) => {
            console.log(`用户反馈: ${type}`, result);
            // 这里可以添加额外的反馈处理逻辑
          }}
        />
      </div>
    </motion.div>
  );
};

export default ResultDisplay;