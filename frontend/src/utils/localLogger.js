/**
 * 简单的本地日志记录工具
 * 用于在前端记录用户操作和反馈
 */

class LocalLogger {
  constructor() {
    this.logs = [];
    this.maxLogs = 100; // 最多保留100条日志
  }

  /**
   * 记录日志
   * @param {string} type - 日志类型: 'query', 'feedback', 'error'
   * @param {object} data - 日志数据
   */
  log(type, data) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      type,
      data,
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    this.logs.push(logEntry);
    
    // 限制日志数量
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // 保存到localStorage
    try {
      localStorage.setItem('app_logs', JSON.stringify(this.logs));
    } catch (error) {
      console.error('保存日志失败:', error);
    }

    // 同时也输出到控制台
    console.log(`[${type}] ${timestamp}:`, data);
  }

  /**
   * 记录查询操作
   */
  logQuery(query, responseTime, resultCount, success = true, error = null) {
    this.log('query', {
      query,
      responseTime,
      resultCount,
      success,
      error
    });
  }

  /**
   * 记录用户反馈
   */
  logFeedback(query, feedbackType, responseTime) {
    this.log('feedback', {
      query,
      feedbackType,
      responseTime,
      feedbackText: feedbackType === 'like' ? '👍 有用' : '👎 没用'
    });
  }

  /**
   * 记录错误
   */
  logError(error, context = '') {
    this.log('error', {
      message: error.message || error,
      stack: error.stack,
      context
    });
  }

  /**
   * 获取所有日志
   */
  getLogs() {
    return this.logs;
  }

  /**
   * 导出日志为文本格式
   */
  exportLogsAsText() {
    let text = '应用日志导出\n';
    text += '导出时间: ' + new Date().toLocaleString() + '\n';
    text += '='.repeat(50) + '\n\n';

    this.logs.forEach(log => {
      const date = new Date(log.timestamp).toLocaleString();
      text += `[${log.type.toUpperCase()}] ${date}\n`;
      
      switch (log.type) {
        case 'query':
          text += `查询: ${log.data.query}\n`;
          text += `响应时间: ${log.data.responseTime}ms\n`;
          text += `结果数量: ${log.data.resultCount}\n`;
          text += `状态: ${log.data.success ? '✅ 成功' : '❌ 失败'}\n`;
          if (log.data.error) {
            text += `错误: ${log.data.error}\n`;
          }
          break;
        case 'feedback':
          text += `反馈: ${log.data.feedbackText}\n`;
          text += `查询: ${log.data.query}\n`;
          text += `响应时间: ${log.data.responseTime}ms\n`;
          break;
        case 'error':
          text += `错误信息: ${log.data.message}\n`;
          text += `上下文: ${log.data.context}\n`;
          break;
      }
      
      text += '-'.repeat(30) + '\n\n';
    });

    return text;
  }

  /**
   * 清空日志
   */
  clearLogs() {
    this.logs = [];
    try {
      localStorage.removeItem('app_logs');
    } catch (error) {
      console.error('清空日志失败:', error);
    }
  }

  /**
   * 从localStorage加载日志
   */
  loadLogs() {
    try {
      const stored = localStorage.getItem('app_logs');
      if (stored) {
        this.logs = JSON.parse(stored);
      }
    } catch (error) {
      console.error('加载日志失败:', error);
      this.logs = [];
    }
  }
}

// 创建全局实例
const localLogger = new LocalLogger();

// 页面加载时尝试恢复日志
if (typeof window !== 'undefined') {
  localLogger.loadLogs();
}

export default localLogger;