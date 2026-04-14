import React, { useState, useEffect } from 'react';
import { Layout, ConfigProvider, theme } from 'antd';
import { motion, AnimatePresence } from 'framer-motion';
import FileUpload from './components/FileUpload';
import QueryInput from './components/QueryInput';
import ResultDisplay from './components/ResultDisplay';
import localLogger from './utils/localLogger';
import './App.css';

const { Content } = Layout;

function App() {
  const [fileInfo, setFileInfo] = useState(null);
  const [queryResult, setQueryResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentQuery, setCurrentQuery] = useState('');
  const [queryStartTime, setQueryStartTime] = useState(null);
  const [responseTime, setResponseTime] = useState(null);
  const [tokenUsage, setTokenUsage] = useState(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleFileUploaded = (info) => {
    setFileInfo(info);
    setQueryResult(null);
    setCurrentQuery('');
  };

  // 查看本地日志的函数
  const viewLocalLogs = () => {
    try {
      const logs = localLogger.exportLogsAsText();
      const newWindow = window.open('', '_blank', 'width=800,height=600');
      
      if (newWindow) {
        const htmlContent = [
          '<html>',
          '<head>',
          '<title>应用日志</title>',
          '<style>',
          'body { font-family: monospace; margin: 20px; background: #f5f5f5; }',
          'pre { white-space: pre-wrap; background: white; padding: 20px; border-radius: 8px; }',
          'button { margin: 10px 0; padding: 8px 16px; background: #1890ff; color: white; border: none; border-radius: 4px; cursor: pointer; }',
          '</style>',
          '</head>',
          '<body>',
          '<h2>应用日志</h2>',
          '<button onclick="window.print()">打印日志</button>',
          '<button onclick="downloadLogs()">下载日志</button>',
          '<pre>' + logs + '</pre>',
          '<script>',
          'function downloadLogs() {',
          '  const blob = new Blob([document.querySelector(\'pre\').textContent], { type: \'text/plain\' });',
          '  const url = URL.createObjectURL(blob);',
          '  const a = document.createElement(\'a\');',
          '  a.href = url;',
          '  a.download = \'app_logs_\' + new Date().toISOString().slice(0, 10) + \'.txt\';',
          '  a.click();',
          '  URL.revokeObjectURL(url);',
          '}',
          '</script>',
          '</body>',
          '</html>'
        ].join('\n');
        
        newWindow.document.write(htmlContent);
      } else {
        message.error('无法打开日志窗口，请检查浏览器设置');
      }
    } catch (error) {
      console.error('查看日志失败:', error);
      message.error('查看日志失败，请稍后重试');
    }
  };

  const handleQuery = async (query, codeType) => {
    setLoading(true);
    setQueryResult(null);
    setCurrentQuery(query);
    setQueryStartTime(Date.now());
    setResponseTime(null);
    setTokenUsage(null);
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 120000);

      const response = await fetch('http://localhost:8000/api/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: query,
          file_path: fileInfo?.file_path,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error('查询失败');
      }

      const data = await response.json();
      setQueryResult(data);
      
      // 计算响应时间
      if (queryStartTime) {
        const responseTimeMs = Date.now() - queryStartTime;
        setResponseTime(responseTimeMs);
        console.log(`查询响应时间: ${responseTimeMs}ms`);
        
        // 记录查询日志到本地
        localLogger.logQuery(
          query,
          responseTimeMs,
          data.result ? data.result.length : 0,
          true,
          null,
          fileInfo?.file_path,
          estimatedTokens
        );
      }
      
      // 这里可以添加token消耗计算逻辑
      // 暂时使用模拟的token消耗
      const estimatedTokens = Math.ceil(query.length * 1.5 + JSON.stringify(data).length * 0.8);
      setTokenUsage(estimatedTokens);
      
    } catch (error) {
      console.error('查询错误:', error);
      
      // 记录错误日志
      if (queryStartTime) {
        const responseTimeMs = Date.now() - queryStartTime;
        localLogger.logQuery(
          query,
          responseTimeMs,
          0,
          false,
          error.message,
          fileInfo?.file_path
        );
      }
      
      if (error.name === 'AbortError') {
        alert('查询超时，请稍后重试或检查网络连接');
      } else {
        alert('查询失败：' + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#1890ff',
          colorSuccess: '#52c41a',
          colorWarning: '#faad14',
          colorError: '#ff4d4f',
          fontFamily: "'Source Sans Pro', 'Segoe UI', system-ui, sans-serif",
        },
      }}
    >
      <Layout style={{ height: '100vh', background: '#ffffff' }}>
        {/* Noise overlay */}
        <div className="noise-overlay" />
        
        {/* Header */}
        <motion.header 
          className="animate-fade-in"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{
            padding: '24px 50px',
            background: '#ffffff',
            borderBottom: '1px solid #f0f0f0',
            position: 'sticky',
            top: 0,
            zIndex: 100,
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
                style={{
                  width: 48,
                  height: 48,
                  background: 'linear-gradient(135deg, #e8d5b7 0%, #ff6b6b 100%)',
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 0 30px rgba(232, 213, 183, 0.3)',
                }}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#16162a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 3v18h18" />
                  <path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3" />
                </svg>
              </motion.div>
              <div>
                <h1 style={{ 
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: '28px',
                  fontWeight: 600,
                  color: '#333333',
                  margin: 0,
                  letterSpacing: '-0.5px',
                }}>
                  数据分析智能体
                </h1>
                <p style={{ 
                  color: '#666666',
                  fontSize: '12px',
                  margin: '4px 0 0 0',
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                }}>
                  AI-Powered Data Intelligence
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={viewLocalLogs}
                style={{
                  background: 'transparent',
                  border: '1px solid #d9d9d9',
                  borderRadius: '8px',
                  padding: '8px 16px',
                  color: '#666666',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                📋 查看日志
              </motion.button>
              <div className="badge badge-primary">
                <span style={{ marginRight: 6 }}>●</span>
                Online
              </div>
            </div>
          </div>
        </motion.header>

        {/* Main Content */}
        <Content style={{ padding: '24px 32px', height: 'calc(100vh - 100px)', overflow: 'hidden' }}>
          <div style={{ 
            width: '100%',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: '380px 1fr',
            gap: 32,
            height: '100%',
          }}>
            {/* Left Sidebar - 数据源和智能查询上下排列 */}
            <motion.div 
              className="animate-slide-left"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                gap: 24,
                height: '100%',
              }}
            >
              <FileUpload onFileUploaded={handleFileUploaded} />
              <QueryInput 
                onQuery={handleQuery} 
                disabled={!fileInfo}
              />
            </motion.div>

            {/* Right Main Area - 全部用于显示查询结果 */}
            <motion.div 
              className="animate-slide-right"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              style={{ 
                display: 'flex', 
                flexDirection: 'column', 
                height: '100%',
                minHeight: 0,
                overflow: 'hidden',
              }}
            >
              <AnimatePresence mode="wait">
                {loading && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                    style={{ 
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      alignItems: 'center',
                      background: 'linear-gradient(135deg, rgba(24, 144, 255, 0.05) 0%, rgba(82, 196, 26, 0.05) 100%)',
                      borderRadius: '20px',
                      border: '1px solid rgba(24, 144, 255, 0.15)',
                    }}
                  >
                    <div className="spinner" />
                    <motion.p 
                      style={{ marginTop: 24, color: '#333333', fontSize: 16, fontWeight: 500 }}
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{ duration: 2, repeat: Infinity }}
                    >
                      正在分析数据...
                    </motion.p>
                    <p style={{ color: '#666666', fontSize: 12, marginTop: 8 }}>
                      {currentQuery}
                    </p>
                  </motion.div>
                )}
                
                {!loading && queryResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5 }}
                    style={{ flex: 1, overflowY: 'auto' }}
                  >
                    <ResultDisplay 
                      result={queryResult} 
                      query={currentQuery}
                      responseTime={responseTime}
                      tokenUsage={tokenUsage}
                    />
                  </motion.div>
                )}
                
                {!loading && !queryResult && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.5 }}
                    style={{ 
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      alignItems: 'center',
                      background: 'linear-gradient(135deg, rgba(24, 144, 255, 0.05) 0%, rgba(82, 196, 26, 0.05) 100%)',
                      borderRadius: '20px',
                      border: '2px dashed rgba(24, 144, 255, 0.15)',
                      minHeight: '100%',
                      padding: '60px 40px',
                    }}
                  >
                    <motion.div
                      animate={{ 
                        scale: [1, 1.08, 1],
                        rotate: [0, 3, -3, 0]
                      }}
                      transition={{ duration: 4, repeat: Infinity }}
                      style={{
                        width: 160,
                        height: 160,
                                              background: 'linear-gradient(135deg, rgba(24, 144, 255, 0.1) 0%, rgba(82, 196, 26, 0.1) 100%)',
                                              borderRadius: '32px',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                              marginBottom: 40,
                                              boxShadow: '0 0 60px rgba(24, 144, 255, 0.2)',                      }}
                    >
                      <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#e8d5b7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 3v18h18" />
                        <path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3" />
                      </svg>
                    </motion.div>
                    <h2 style={{ 
                      fontFamily: "'Playfair Display', Georgia, serif",
                      fontSize: 48,
                      fontWeight: 600,
                      color: '#333333',
                      margin: '0 0 16px 0',
                      letterSpacing: '1px',
                    }}>
                      准备就绪
                    </h2>
                    <p style={{ 
                      color: '#666666', 
                      fontSize: 18, 
                      textAlign: 'center', 
                      maxWidth: 500,
                      lineHeight: 1.8,
                      fontWeight: 400,
                    }}>
                      上传数据文件并输入查询，开始您的数据探索之旅
                    </p>
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.8, delay: 0.3 }}
                      style={{
                        marginTop: 40,
                        display: 'flex',
                        gap: 16,
                        flexWrap: 'wrap',
                        justifyContent: 'center',
                      }}
                    >
                      {['Excel', 'CSV', '智能分析', '可视化'].map((item, index) => (
                        <motion.span
                          key={item}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.5, delay: 0.4 + index * 0.1 }}
                          style={{
                            padding: '8px 20px',
                            background: 'rgba(24, 144, 255, 0.1)',
                            border: '1px solid rgba(24, 144, 255, 0.2)',
                            borderRadius: '24px',
                            color: '#1890ff',
                            fontSize: 14,
                            fontWeight: 500,
                          }}
                        >
                          {item}
                        </motion.span>
                      ))}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>
        </Content>
      </Layout>
    </ConfigProvider>
  );
}

export default App;