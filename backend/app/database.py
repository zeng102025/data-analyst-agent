import sqlite3
import json
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
import os
from .models import UserFeedback, QueryLog, FeedbackStats, LogStats

class DatabaseManager:
    def __init__(self, db_path: str = "data/analytics.db"):
        self.db_path = db_path
        self.init_database()
    
    def init_database(self):
        """初始化数据库和表结构"""
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            
            # 创建用户反馈表
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS user_feedback (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    query TEXT NOT NULL,
                    result TEXT NOT NULL, -- JSON字符串
                    feedback_type TEXT NOT NULL CHECK (feedback_type IN ('like', 'dislike')),
                    response_time REAL NOT NULL,
                    token_usage INTEGER,
                    timestamp TEXT NOT NULL,
                    user_agent TEXT,
                    ip_address TEXT,
                    session_id TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # 创建查询日志表
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS query_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    query TEXT NOT NULL,
                    file_path TEXT,
                    response_time REAL NOT NULL,
                    token_usage INTEGER,
                    result_count INTEGER NOT NULL,
                    columns TEXT NOT NULL, -- JSON字符串
                    timestamp TEXT NOT NULL,
                    user_agent TEXT,
                    ip_address TEXT,
                    session_id TEXT,
                    success BOOLEAN DEFAULT 1,
                    error_message TEXT,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # 创建索引以提高查询性能
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_feedback_timestamp ON user_feedback(timestamp)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_feedback_type ON user_feedback(feedback_type)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_logs_timestamp ON query_logs(timestamp)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_logs_success ON query_logs(success)')
            
            conn.commit()
    
    def save_user_feedback(self, feedback: UserFeedback) -> int:
        """保存用户反馈"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO user_feedback (
                    query, result, feedback_type, response_time, token_usage,
                    timestamp, user_agent, ip_address, session_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                feedback.query,
                json.dumps(feedback.result),
                feedback.feedback_type,
                feedback.response_time,
                feedback.token_usage,
                feedback.timestamp,
                feedback.user_agent,
                feedback.ip_address,
                feedback.session_id
            ))
            conn.commit()
            return cursor.lastrowid
    
    def save_query_log(self, log: QueryLog) -> int:
        """保存查询日志"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                INSERT INTO query_logs (
                    query, file_path, response_time, token_usage, result_count,
                    columns, timestamp, user_agent, ip_address, session_id,
                    success, error_message
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                log.query,
                log.file_path,
                log.response_time,
                log.token_usage,
                log.result_count,
                json.dumps(log.columns),
                log.timestamp,
                log.user_agent,
                log.ip_address,
                log.session_id,
                log.success,
                log.error_message
            ))
            conn.commit()
            return cursor.lastrowid
    
    def check_existing_feedback(self, query: str, timestamp: str, time_window_minutes: int = 60) -> Optional[Dict[str, Any]]:
        """检查是否已有反馈记录"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            # 检查在指定时间窗口内是否有相同查询的反馈
            cursor.execute('''
                SELECT feedback_type, created_at 
                FROM user_feedback 
                WHERE query = ? 
                AND datetime(timestamp) >= datetime(?, '-{} minutes')
                ORDER BY created_at DESC
                LIMIT 1
            '''.format(time_window_minutes), (query, timestamp))
            
            result = cursor.fetchone()
            if result:
                return {
                    'has_feedback': True,
                    'feedback_type': result[0],
                    'created_at': result[1]
                }
            return {'has_feedback': False}
    
    def get_feedback_stats(self) -> FeedbackStats:
        """获取反馈统计信息"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            
            # 获取点赞和点踩数量
            cursor.execute('SELECT COUNT(*) FROM user_feedback WHERE feedback_type = "like"')
            likes = cursor.fetchone()[0]
            
            cursor.execute('SELECT COUNT(*) FROM user_feedback WHERE feedback_type = "dislike"')
            dislikes = cursor.fetchone()[0]
            
            total = likes + dislikes
            like_rate = (likes / total * 100) if total > 0 else 0
            
            # 获取总查询数量（用于计算反馈率）
            cursor.execute('SELECT COUNT(*) FROM query_logs')
            total_queries = cursor.fetchone()[0]
            
            return FeedbackStats(
                total_likes=likes,
                total_dislikes=dislikes,
                like_rate=round(like_rate, 2),
                total_queries=total_queries
            )
    
    def get_log_stats(self, days: int = 30) -> LogStats:
        """获取日志统计信息"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            
            # 总查询数量
            cursor.execute('SELECT COUNT(*) FROM query_logs')
            total_queries = cursor.fetchone()[0]
            
            # 平均响应时间
            cursor.execute('SELECT AVG(response_time) FROM query_logs WHERE success = 1')
            avg_response_time = cursor.fetchone()[0] or 0
            
            # 总Token消耗
            cursor.execute('SELECT SUM(token_usage) FROM query_logs WHERE token_usage IS NOT NULL')
            total_tokens = cursor.fetchone()[0] or 0
            
            # 成功率
            cursor.execute('SELECT COUNT(*) FROM query_logs WHERE success = 1')
            success_count = cursor.fetchone()[0]
            success_rate = (success_count / total_queries * 100) if total_queries > 0 else 0
            
            # 每日统计（最近N天）
            cursor.execute('''
                SELECT 
                    DATE(created_at) as date,
                    COUNT(*) as query_count,
                    AVG(response_time) as avg_response_time,
                    SUM(token_usage) as total_tokens,
                    SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END) as success_count
                FROM query_logs
                WHERE created_at >= datetime('now', '-{} days')
                GROUP BY DATE(created_at)
                ORDER BY date DESC
            '''.format(days))
            
            daily_stats = []
            for row in cursor.fetchall():
                daily_stats.append({
                    'date': row[0],
                    'query_count': row[1],
                    'avg_response_time': round(row[2], 2) if row[2] else 0,
                    'total_tokens': row[3] or 0,
                    'success_count': row[4],
                    'success_rate': round((row[4] / row[1] * 100), 2) if row[1] > 0 else 0
                })
            
            return LogStats(
                total_queries=total_queries,
                avg_response_time=round(avg_response_time, 2),
                total_tokens=total_tokens,
                success_rate=round(success_rate, 2),
                daily_stats=daily_stats
            )
    
    def get_recent_feedbacks(self, limit: int = 50) -> List[Dict[str, Any]]:
        """获取最近的反馈记录"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                SELECT 
                    query, feedback_type, response_time, token_usage,
                    timestamp, created_at
                FROM user_feedback
                ORDER BY created_at DESC
                LIMIT ?
            ''', (limit,))
            
            results = []
            for row in cursor.fetchall():
                results.append({
                    'query': row[0],
                    'feedback_type': row[1],
                    'response_time': row[2],
                    'token_usage': row[3],
                    'timestamp': row[4],
                    'created_at': row[5]
                })
            return results
    
    def get_recent_logs(self, limit: int = 50) -> List[Dict[str, Any]]:
        """获取最近的查询日志"""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute('''
                SELECT 
                    query, file_path, response_time, token_usage,
                    result_count, success, error_message, timestamp, created_at
                FROM query_logs
                ORDER BY created_at DESC
                LIMIT ?
            ''', (limit,))
            
            results = []
            for row in cursor.fetchall():
                results.append({
                    'query': row[0],
                    'file_path': row[1],
                    'response_time': row[2],
                    'token_usage': row[3],
                    'result_count': row[4],
                    'success': bool(row[5]),
                    'error_message': row[6],
                    'timestamp': row[7],
                    'created_at': row[8]
                })
            return results

# 全局数据库实例
db_manager = DatabaseManager()